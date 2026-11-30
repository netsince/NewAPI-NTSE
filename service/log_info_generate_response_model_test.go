package service

import (
	"testing"

	"github.com/QuantumNous/new-api/common"
	"github.com/QuantumNous/new-api/model"
	relaycommon "github.com/QuantumNous/new-api/relay/common"
)

// The admin switch only decides whether the usage log carries the observation.
// Both directions are asserted so a stuck-on or stuck-off gate fails here.
func TestAppendResponseModelLogInfoHonoursSwitch(t *testing.T) {
	previous := common.ResponseModelWarningEnabled
	t.Cleanup(func() { common.ResponseModelWarningEnabled = previous })

	info := &relaycommon.RelayInfo{}
	info.OriginModelName = "vendor/model-a"
	info.ResponseModel = &relaycommon.ResponseModel{
		RequestedModel: "vendor/model-a",
		UpstreamModel:  "model-a-20260101",
		ReturnedModel:  "other-model",
	}

	common.ResponseModelWarningEnabled = true
	enabled := model.NewLogOther()
	AppendResponseModelLogInfo(info, enabled)
	if _, ok := enabled.Snapshot()["response_model"]; !ok {
		t.Fatal("enabled: expected response_model to be recorded")
	}

	common.ResponseModelWarningEnabled = false
	disabled := model.NewLogOther()
	AppendResponseModelLogInfo(info, disabled)
	if _, ok := disabled.Snapshot()["response_model"]; ok {
		t.Fatal("disabled: expected response_model to be withheld")
	}
}
