import {_decorator, Component, Label} from 'cc';
import {SublevelInfo} from './sublevel_info';

const {ccclass, property} = _decorator;

@ccclass('level_info')
export class LevelInfo extends Component {
    @property(Label)
    level: Label = null;

    @property(SublevelInfo)
    sublevel1: SublevelInfo = null;

    @property(SublevelInfo)
    sublevel2: SublevelInfo = null;

    start() {

    }

    // 设置关卡
    setLevel(level: number, name?: string | null) {
        this.level.string = '第' + level.toString() + '关';
        if (name != null) {
            this.level.string += '\n' + name;
        }
    }

    // 设置子关卡
    setSublevel(sublevel: number) {
        this.sublevel1.setPassStatus(sublevel >= 1);
        this.sublevel2.setPassStatus(sublevel == 2);
    }
}
