package model

import (
	"errors"

	"github.com/QuantumNous/new-api/common"
	"github.com/QuantumNous/new-api/logger"
	"github.com/QuantumNous/new-api/setting/operation_setting"
	"gorm.io/gorm"
)

// settleRedemptionRebate pays the inviter once per invitee, on the invitee's
// first redeemed code. It runs inside the redeem transaction so the payout and
// the redemption commit together: a payout either happened with the code or not
// at all, never twice.
//
// Returns the inviter id and the quota paid; both zero when nothing was paid.
func settleRedemptionRebate(tx *gorm.DB, inviteeId int, redemption *Redemption) (int, int) {
	setting := operation_setting.GetRedemptionRebateSetting()
	if redemption == nil || redemption.ExcludeRebate {
		return 0, 0
	}
	rebate := setting.RebateFor(redemption.Quota)
	if rebate <= 0 {
		return 0, 0
	}

	var invitee User
	if err := tx.Select("id", "inviter_id", "redemption_rebate_paid").First(&invitee, inviteeId).Error; err != nil {
		if !errors.Is(err, gorm.ErrRecordNotFound) {
			common.SysError(common.LogText("redemption rebate: read invitee %d failed: %v", inviteeId, err))
		}
		return 0, 0
	}
	if invitee.InviterId <= 0 || invitee.InviterId == inviteeId {
		return 0, 0
	}
	if invitee.RedemptionRebatePaid {
		return 0, 0
	}

	// The flag is the mutex: whichever redemption flips it first owns the payout,
	// so two codes redeemed at once cannot both pay.
	claim := tx.Model(&User{}).
		Where("id = ? AND redemption_rebate_paid = ?", inviteeId, false).
		Update("redemption_rebate_paid", true)
	if claim.Error != nil {
		common.SysError(common.LogText("redemption rebate: claim %d failed: %v", inviteeId, claim.Error))
		return 0, 0
	}
	if claim.RowsAffected == 0 {
		return 0, 0
	}

	if err := creditTopUpQuota(tx, invitee.InviterId, rebate, nil); err != nil {
		common.SysError(common.LogText("redemption rebate: credit inviter %d failed: %v", invitee.InviterId, err))
		// Leaving the flag set keeps the payout from retrying forever on a full
		// wallet; the failure is in the log and the redemption record.
		return 0, 0
	}
	return invitee.InviterId, rebate
}

// recordRedemptionRebate writes the inviter's log line and refreshes their
// cached quota. Called after the redeem transaction commits.
func recordRedemptionRebate(inviterId int, rebate int, redemptionId int, inviteeId int) {
	if inviterId <= 0 || rebate <= 0 {
		return
	}
	syncCreditUserQuotaCache(inviterId, rebate, common.LogText("redemption rebate"))
	RecordLog(inviterId, LogTypeTopup, common.NewMessage(
		"Referral rebate {{quota}} from invitee #{{invitee}} redeeming code #{{id}}",
		map[string]any{
			"quota":   logger.FormatQuota(rebate),
			"invitee": inviteeId,
			"id":      redemptionId,
		}))
}
