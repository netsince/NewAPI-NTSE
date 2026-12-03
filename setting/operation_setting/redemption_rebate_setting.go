package operation_setting

import (
	"math"

	"github.com/QuantumNous/new-api/setting/config"
)

// RedemptionRebateSetting pays the inviter a share of the first redemption code
// an invitee uses. Codes are only issued through paid channels, so the payout is
// a share of revenue that already arrived rather than credit minted on signup.
type RedemptionRebateSetting struct {
	Enabled bool `json:"enabled"`
	// Rate is the share of the redeemed quota paid to the inviter, 0-1.
	Rate float64 `json:"rate"`
	// CapQuota bounds one payout so a large code cannot drain the budget.
	CapQuota int `json:"cap_quota"`
}

var redemptionRebateSetting = RedemptionRebateSetting{
	Enabled:  false,
	Rate:     0.3,
	CapQuota: 50_000_000,
}

func init() {
	config.GlobalConfig.Register("redemption_rebate_setting", &redemptionRebateSetting)
}

func GetRedemptionRebateSetting() *RedemptionRebateSetting {
	return &redemptionRebateSetting
}

// RebateFor returns the quota an inviter earns for a redeemed code, already
// capped. Zero means no payout.
func (s *RedemptionRebateSetting) RebateFor(redeemedQuota int) int {
	if s == nil || !s.Enabled || s.Rate <= 0 || redeemedQuota <= 0 {
		return 0
	}
	rebate := int(math.Round(float64(redeemedQuota) * s.Rate))
	if s.CapQuota > 0 && rebate > s.CapQuota {
		rebate = s.CapQuota
	}
	if rebate < 0 {
		return 0
	}
	return rebate
}
