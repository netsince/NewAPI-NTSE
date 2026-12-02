package controller

import (
	"strconv"

	"github.com/QuantumNous/new-api/common"
	"github.com/QuantumNous/new-api/model"
	"github.com/gin-gonic/gin"
)

// GetRegisterIPGuards lists locked or active registration guards so an
// administrator can see who is blocked and until when.
func GetRegisterIPGuards(c *gin.Context) {
	page, _ := strconv.Atoi(c.DefaultQuery("page", "1"))
	size, _ := strconv.Atoi(c.DefaultQuery("page_size", "20"))
	if page < 1 {
		page = 1
	}
	if size < 1 || size > 100 {
		size = 20
	}
	items, total, err := model.ListRegisterIPGuards((page-1)*size, size)
	if err != nil {
		common.ApiError(c, err)
		return
	}
	common.ApiSuccess(c, gin.H{"items": items, "total": total, "page": page, "page_size": size})
}

// UnlockRegisterIP releases one address so it can register again immediately.
func UnlockRegisterIP(c *gin.Context) {
	var request struct {
		IP string `json:"ip"`
	}
	if err := common.DecodeJson(c.Request.Body, &request); err != nil || request.IP == "" {
		common.ApiErrorT(c, "Invalid parameters")
		return
	}
	if err := model.UnlockRegisterIP(request.IP); err != nil {
		common.ApiError(c, err)
		return
	}
	recordManageAudit(c, "register_ip_guard.unlock", map[string]any{"ip": request.IP})
	common.ApiSuccess(c, gin.H{"ip": request.IP})
}
