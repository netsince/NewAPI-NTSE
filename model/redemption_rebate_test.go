package model

import (
	"fmt"
	"sync"
	"testing"

	"github.com/QuantumNous/new-api/common"
	"github.com/QuantumNous/new-api/setting/operation_setting"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
	"gorm.io/gorm"
)

// prepareRebateEnv migrates the redemption table and restores the global rebate
// setting when the test ends, so one test cannot leak its rates into the next.
func prepareRebateEnv(t *testing.T) {
	t.Helper()
	require.NoError(t, DB.AutoMigrate(&Redemption{}))
	previous := *operation_setting.GetRedemptionRebateSetting()
	t.Cleanup(func() {
		*operation_setting.GetRedemptionRebateSetting() = previous
		DB.Exec("DELETE FROM redemptions")
		DB.Exec("DELETE FROM users")
		DB.Exec("DELETE FROM logs")
	})
}

func rebateSetting(enabled bool, rate float64, capQuota int) {
	s := operation_setting.GetRedemptionRebateSetting()
	s.Enabled = enabled
	s.Rate = rate
	s.CapQuota = capQuota
}

func insertRebateUser(t *testing.T, name string, inviterId int, quota int) *User {
	t.Helper()
	user := User{
		Username:  name,
		Password:  "test-password-123",
		AffCode:   fmt.Sprintf("aff-%s", name),
		InviterId: inviterId,
		Quota:     quota,
		Status:    common.UserStatusEnabled,
	}
	require.NoError(t, DB.Create(&user).Error)
	return &user
}

func TestRedemptionRebateFor(t *testing.T) {
	prepareRebateEnv(t)

	const redeemed = 1_000_000
	cases := []struct {
		name    string
		enabled bool
		rate    float64
		cap     int
		want    int
	}{
		{"disabled pays nothing", false, 0.3, 0, 0},
		{"rate applies", true, 0.3, 0, 300_000},
		{"cap clamps a large code", true, 0.3, 100_000, 100_000},
		{"zero cap means uncapped", true, 0.5, 0, 500_000},
		{"zero rate pays nothing", true, 0, 0, 0},
		{"negative rate pays nothing", true, -0.5, 0, 0},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			rebateSetting(tc.enabled, tc.rate, tc.cap)
			assert.Equal(t, tc.want, operation_setting.GetRedemptionRebateSetting().RebateFor(redeemed))
		})
	}
}

func TestSettleRedemptionRebate(t *testing.T) {
	prepareRebateEnv(t)
	rebateSetting(true, 0.3, 0)

	t.Run("pays the inviter once per invitee", func(t *testing.T) {
		inviter := insertRebateUser(t, "inviter-a", 0, 0)
		invitee := insertRebateUser(t, "invitee-a", inviter.Id, 0)

		var paidInviter, paidQuota int
		require.NoError(t, DB.Transaction(func(tx *gorm.DB) error {
			paidInviter, paidQuota = settleRedemptionRebate(tx, invitee.Id, &Redemption{Id: 1, Quota: 1_000_000})
			return nil
		}))
		assert.Equal(t, inviter.Id, paidInviter)
		assert.Equal(t, 300_000, paidQuota)

		var refreshed User
		require.NoError(t, DB.First(&refreshed, inviter.Id).Error)
		assert.Equal(t, 300_000, refreshed.Quota, "inviter wallet is credited")

		require.NoError(t, DB.Transaction(func(tx *gorm.DB) error {
			paidInviter, paidQuota = settleRedemptionRebate(tx, invitee.Id, &Redemption{Id: 2, Quota: 1_000_000})
			return nil
		}))
		assert.Equal(t, 0, paidInviter, "a second code must not pay again")
		assert.Equal(t, 0, paidQuota)
	})

	t.Run("respects the cap", func(t *testing.T) {
		rebateSetting(true, 0.3, 100_000)
		inviter := insertRebateUser(t, "inviter-cap", 0, 0)
		invitee := insertRebateUser(t, "invitee-cap", inviter.Id, 0)

		var paidQuota int
		require.NoError(t, DB.Transaction(func(tx *gorm.DB) error {
			_, paidQuota = settleRedemptionRebate(tx, invitee.Id, &Redemption{Id: 3, Quota: 50_000_000})
			return nil
		}))
		assert.Equal(t, 100_000, paidQuota)
	})

	t.Run("skips an excluded code", func(t *testing.T) {
		inviter := insertRebateUser(t, "inviter-excluded", 0, 0)
		invitee := insertRebateUser(t, "invitee-excluded", inviter.Id, 0)

		var paidQuota int
		require.NoError(t, DB.Transaction(func(tx *gorm.DB) error {
			_, paidQuota = settleRedemptionRebate(tx, invitee.Id, &Redemption{Id: 4, Quota: 1_000_000, ExcludeRebate: true})
			return nil
		}))
		assert.Equal(t, 0, paidQuota)
})

	t.Run("skips a user without an inviter", func(t *testing.T) {
		invitee := insertRebateUser(t, "invitee-solo", 0, 0)

		var paidQuota int
		require.NoError(t, DB.Transaction(func(tx *gorm.DB) error {
			_, paidQuota = settleRedemptionRebate(tx, invitee.Id, &Redemption{Id: 5, Quota: 1_000_000})
			return nil
		}))
		assert.Equal(t, 0, paidQuota)
	})

	t.Run("skips self referral", func(t *testing.T) {
		invitee := insertRebateUser(t, "invitee-self", 0, 0)
		require.NoError(t, DB.Model(&User{}).Where("id = ?", invitee.Id).Update("inviter_id", invitee.Id).Error)

		var paidQuota int
		require.NoError(t, DB.Transaction(func(tx *gorm.DB) error {
			_, paidQuota = settleRedemptionRebate(tx, invitee.Id, &Redemption{Id: 6, Quota: 1_000_000})
			return nil
		}))
		assert.Equal(t, 0, paidQuota)
	})

	t.Run("pays nothing when disabled", func(t *testing.T) {
		rebateSetting(false, 0.3, 0)
		inviter := insertRebateUser(t, "inviter-off", 0, 0)
		invitee := insertRebateUser(t, "invitee-off", inviter.Id, 0)

		var paidQuota int
		require.NoError(t, DB.Transaction(func(tx *gorm.DB) error {
			_, paidQuota = settleRedemptionRebate(tx, invitee.Id, &Redemption{Id: 7, Quota: 1_000_000})
			return nil
		}))
		assert.Equal(t, 0, paidQuota)
	})
}

func TestRedeemPaysInviterOnFirstCodeOnly(t *testing.T) {
	prepareRebateEnv(t)
	rebateSetting(true, 0.3, 0)

	inviter := insertRebateUser(t, "inviter-redeem", 0, 0)
	invitee := insertRebateUser(t, "invitee-redeem", inviter.Id, 0)

	first := Redemption{Key: "rebate-test-code-1", Name: "first", Quota: 1_000_000, Status: common.RedemptionCodeStatusEnabled}
	second := Redemption{Key: "rebate-test-code-2", Name: "second", Quota: 1_000_000, Status: common.RedemptionCodeStatusEnabled}
	require.NoError(t, DB.Create(&first).Error)
	require.NoError(t, DB.Create(&second).Error)

	_, err := Redeem(first.Key, invitee.Id)
	require.NoError(t, err)

	var credited InviterSnapshot
	require.NoError(t, DB.Model(&User{}).Select("quota as quota").Where("id = ?", inviter.Id).Scan(&credited).Error)
	assert.Equal(t, 300_000, credited.Quota, "first redemption pays the inviter")

	var firstCode Redemption
	require.NoError(t, DB.First(&firstCode, first.Id).Error)
	assert.Equal(t, 300_000, firstCode.RebateQuota, "the payout is recorded on the code")

	_, err = Redeem(second.Key, invitee.Id)
	require.NoError(t, err)

	var afterSecond InviterSnapshot
	require.NoError(t, DB.Model(&User{}).Select("quota as quota").Where("id = ?", inviter.Id).Scan(&afterSecond).Error)
	assert.Equal(t, 300_000, afterSecond.Quota, "the second redemption pays nothing more")
}


func TestSettleRedemptionRebateConcurrent(t *testing.T) {
	prepareRebateEnv(t)
	rebateSetting(true, 0.3, 0)

	inviter := insertRebateUser(t, "inviter-race", 0, 0)
	invitee := insertRebateUser(t, "invitee-race", inviter.Id, 0)

	const workers = 8
	results := make([]int, workers)
	errs := make([]error, workers)
	var wg sync.WaitGroup
	for i := 0; i < workers; i++ {
		wg.Add(1)
		go func(index int) {
			defer wg.Done()
			errs[index] = DB.Transaction(func(tx *gorm.DB) error {
				_, paid := settleRedemptionRebate(tx, invitee.Id, &Redemption{Id: 100 + index, Quota: 1_000_000})
				results[index] = paid
				return nil
			})
		}(i)
	}
	wg.Wait()

	total := 0
	for i := range results {
		require.NoError(t, errs[i])
		total += results[i]
	}
	assert.Equal(t, 300_000, total, "only one concurrent redemption may pay")

	var refreshed User
	require.NoError(t, DB.First(&refreshed, inviter.Id).Error)
	assert.Equal(t, 300_000, refreshed.Quota)
}
// InviterSnapshot reads one column without loading the whole user row.
type InviterSnapshot struct {
	Quota int
}
func TestReclaimRedemptionRebate(t *testing.T) {
	prepareRebateEnv(t)
	rebateSetting(true, 0.3, 0)

	inviter := insertRebateUser(t, "inviter-reclaim", 0, 0)
	invitee := insertRebateUser(t, "invitee-reclaim", inviter.Id, 0)

	code := Redemption{Key: "reclaim-code-1", Name: "c", Quota: 1_000_000, Status: common.RedemptionCodeStatusEnabled}
	require.NoError(t, DB.Create(&code).Error)
	_, err := Redeem(code.Key, invitee.Id)
	require.NoError(t, err)

	var afterPay User
	require.NoError(t, DB.First(&afterPay, inviter.Id).Error)
	require.Equal(t, 300_000, afterPay.Quota)

	paidInviter, paidQuota := ReclaimRedemptionRebate(invitee.Id)
	assert.Equal(t, inviter.Id, paidInviter)
	assert.Equal(t, 300_000, paidQuota)

	var afterReclaim User
	require.NoError(t, DB.First(&afterReclaim, inviter.Id).Error)
	assert.Equal(t, 0, afterReclaim.Quota)

	againInviter, againQuota := ReclaimRedemptionRebate(invitee.Id)
	assert.Equal(t, 0, againInviter, "a second disable must not debit twice")
	assert.Equal(t, 0, againQuota)
}

func TestReclaimRedemptionRebateFloorsAtZero(t *testing.T) {
	prepareRebateEnv(t)
	rebateSetting(true, 0.3, 0)

	inviter := insertRebateUser(t, "inviter-floor", 0, 0)
	invitee := insertRebateUser(t, "invitee-floor", inviter.Id, 0)

	code := Redemption{Key: "reclaim-code-floor", Name: "c", Quota: 1_000_000, Status: common.RedemptionCodeStatusEnabled}
	require.NoError(t, DB.Create(&code).Error)
	_, err := Redeem(code.Key, invitee.Id)
	require.NoError(t, err)

	// The inviter spends the rebate before the invitee is banned.
	require.NoError(t, DB.Model(&User{}).Where("id = ?", inviter.Id).Update("quota", 100).Error)

	_, reclaimed := ReclaimRedemptionRebate(invitee.Id)
	assert.Equal(t, 300_000, reclaimed)

	var after User
	require.NoError(t, DB.First(&after, inviter.Id).Error)
	assert.Equal(t, 0, after.Quota, "a spent wallet floors at zero, never negative")
}
