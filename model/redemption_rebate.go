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


// ReclaimRedemptionRebate takes back the rebate an inviter received for this
// invitee, used when the invitee is disabled or deleted for abuse. The inviter's
// wallet floors at zero: a spendable balance must never go negative, and a
// partial clawback is still recorded.
//
// Returns the inviter id and the quota actually removed.
func ReclaimRedemptionRebate(inviteeId int) (int, int) {
	if inviteeId <= 0 {
		return 0, 0
	}
	var redemption Redemption
	err := DB.Where("used_user_id = ? AND rebate_quota > 0 AND rebate_reclaimed = ?", inviteeId, false).
		Order("id ASC").First(&redemption).Error
	if err != nil {
		if !errors.Is(err, gorm.ErrRecordNotFound) {
			common.SysError(common.LogText("rebate reclaim: lookup invitee %d failed: %v", inviteeId, err))
		}
		return 0, 0
	}

	var invitee User
	if err := DB.Unscoped().Select("id", "inviter_id").First(&invitee, inviteeId).Error; err != nil {
		return 0, 0
	}
	if invitee.InviterId <= 0 || invitee.InviterId == inviteeId {
		return 0, 0
	}

	// Claim the clawback first: only one disable wins, so a repeated ban is a no-op.
	claim := DB.Model(&Redemption{}).
		Where("id = ? AND rebate_reclaimed = ?", redemption.Id, false).
		Update("rebate_reclaimed", true)
	if claim.Error != nil || claim.RowsAffected == 0 {
		return 0, 0
	}

	result := DB.Model(&User{}).
		Where("id = ?", invitee.InviterId).
		Update("quota", gorm.Expr("CASE WHEN quota >= ? THEN quota - ? ELSE 0 END", redemption.RebateQuota, redemption.RebateQuota))
	if result.Error != nil {
		common.SysError(common.LogText("rebate reclaim: debit inviter %d failed: %v", invitee.InviterId, result.Error))
		return 0, 0
	}

	syncCreditUserQuotaCache(invitee.InviterId, -redemption.RebateQuota, common.LogText("rebate reclaim"))
	RecordLog(invitee.InviterId, LogTypeTopup, common.NewMessage(
		"Referral rebate {{quota}} reclaimed: invitee #{{invitee}} was disabled",
		map[string]any{"quota": logger.FormatQuota(redemption.RebateQuota), "invitee": inviteeId},
	))
	return invitee.InviterId, redemption.RebateQuota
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
