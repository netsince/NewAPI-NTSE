package model

import (
	"errors"
	"time"

	"github.com/QuantumNous/new-api/common"
	"gorm.io/gorm"
)

// RegisterIPGuard counts successful registrations per source IP per local day.
// It exists because a single host can mint accounts faster than the mailbox
// policy can stop it, and the site owner needs a place to see and release a
// lock without touching the database by hand.
type RegisterIPGuard struct {
	IP          string `json:"ip" gorm:"primaryKey;size:64"`
	Day         string `json:"day" gorm:"size:10"`
	Count       int    `json:"count"`
	LockedUntil int64  `json:"locked_until"`
	UpdatedTime int64  `json:"updated_time"`
}

func (RegisterIPGuard) TableName() string {
	return "register_ip_guards"
}

// RegisterIPDailyLimit is how many registrations one IP may complete per day
// before the address is locked for RegisterIPLockDuration.
const RegisterIPDailyLimit = 2

const RegisterIPLockDuration = 24 * time.Hour

func registerGuardDay() string {
	return time.Now().Format("2006-01-02")
}

// RegisterIPLockedUntil reports the lock deadline for an IP, or zero when it is
// free to register. A lock outlives the day that produced it.
func RegisterIPLockedUntil(ip string) (int64, error) {
	if ip == "" {
		return 0, nil
	}
	var guard RegisterIPGuard
	err := DB.Where("ip = ?", ip).First(&guard).Error
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return 0, nil
		}
		return 0, err
	}
	if guard.LockedUntil > common.GetTimestamp() {
		return guard.LockedUntil, nil
	}
	return 0, nil
}

// RecordRegisterIPSuccess counts one registration and locks the IP once it
// passes the daily limit. It returns the lock deadline when the caller should
// treat this registration as the one that closed the door.
func RecordRegisterIPSuccess(ip string) (int64, error) {
	if ip == "" {
		return 0, nil
	}
	now := common.GetTimestamp()
	day := registerGuardDay()
	var guard RegisterIPGuard
	err := DB.Where("ip = ?", ip).First(&guard).Error
	if err != nil {
		if !errors.Is(err, gorm.ErrRecordNotFound) {
			return 0, err
		}
		guard = RegisterIPGuard{IP: ip, Day: day, Count: 0}
	}
	if guard.Day != day {
		guard.Day = day
		guard.Count = 0
	}
	guard.Count++
	guard.UpdatedTime = now
	if guard.Count >= RegisterIPDailyLimit {
		guard.LockedUntil = time.Now().Add(RegisterIPLockDuration).Unix()
	}
	if err := DB.Save(&guard).Error; err != nil {
		return 0, err
	}
	return guard.LockedUntil, nil
}

// ListRegisterIPGuards returns the guards an administrator may want to inspect,
// locked ones first so the page opens on what needs attention.
func ListRegisterIPGuards(offset, limit int) ([]RegisterIPGuard, int64, error) {
	now := common.GetTimestamp()
	var total int64
	q := DB.Model(&RegisterIPGuard{}).Where("locked_until > ? OR day = ?", now, registerGuardDay())
	if err := q.Count(&total).Error; err != nil {
		return nil, 0, err
	}
	var guards []RegisterIPGuard
	err := DB.Where("locked_until > ? OR day = ?", now, registerGuardDay()).
		Order("locked_until DESC, updated_time DESC").
		Offset(offset).Limit(limit).Find(&guards).Error
	return guards, total, err
}

// UnlockRegisterIP clears the lock and the day's count so the address can
// register again immediately.
func UnlockRegisterIP(ip string) error {
	return DB.Model(&RegisterIPGuard{}).Where("ip = ?", ip).Updates(map[string]any{
		"locked_until": 0,
		"count":        0,
		"day":          registerGuardDay(),
		"updated_time": common.GetTimestamp(),
	}).Error
}
