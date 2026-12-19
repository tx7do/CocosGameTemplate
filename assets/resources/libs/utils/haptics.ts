import {IntegrationPlatform} from "db://assets/resources/libs/platform/integration";
import SystemSetting from "db://assets/resources/common/scripts/configs/system_configs";

/**
 * 震动封装：受系统设置里的「震动」开关控制（微信/抖音真机可用，其它平台空实现）。
 * 用法：Haptics.vibrate() 短震；Haptics.vibrate(true) 长震。
 */
export class Haptics {
    /** 触发震动；震动开关关闭时为空操作 */
    public static vibrate(long = false) {
        if (!SystemSetting.instance.options.enableVibrate) {
            return;
        }
        IntegrationPlatform.instance.vibrate(long);
    }
}
