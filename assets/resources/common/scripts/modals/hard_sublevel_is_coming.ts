import {_decorator, Component, Node, v3, tween, math, log} from 'cc';
import {GameAudioManager} from "db://assets/resources/libs/utils/audio_manager";
import {AudioName} from "db://assets/resources/common/scripts/configs/audio_list";

const {ccclass, property} = _decorator;

@ccclass('hard_sublevel_is_coming')
export class HardSublevelIsComing extends Component {
    @property(Node)
    track: Node = null;

    @property(Node)
    text: Node = null;

    async start() {
        await GameAudioManager.instance.playAudio(AudioName.HardLevel);

        // 履带，循环卷动
        tween(this.track)
            .by(3, {position: v3(2000, 0, 0)})
            .call(function () {
                // this.track.setPosition(-565, this.track.y);
                this.node.destroy();
            }.bind(this))
            .start();

        // 文本飞入
        tween(this.text)
            .to(0.2, {position: v3(-15, 218, 0)}, {
                onComplete: (target?: object) => {
                    // log('呼吸放缩')
                    tween(this.text)
                        .to(0.2, {scale: math.v3(0.8, 0.8, 0)})
                        .delay(0.2)
                        .to(0.2, {scale: math.v3(1, 1, 0)})
                        .union()
                        .repeatForever()
                        .start()
                }
            })
            .start();
    }
}
