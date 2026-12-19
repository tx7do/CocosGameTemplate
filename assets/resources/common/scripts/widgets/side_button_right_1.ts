import {_decorator, Component, tween} from 'cc';

const {ccclass} = _decorator;

@ccclass('side_button_right_1')
export class side_button_right_1 extends Component {
    start() {
        tween(this.node.getChildByName('icon'))
            .to(0.15, {angle: -15})
            .to(0.15, {angle: 15})
            .to(0.15, {angle: 0})
            .to(0.15, {angle: -15})
            .to(0.15, {angle: 15})
            .to(0.15, {angle: 0})
            .to(0.15, {angle: -15})
            .to(0.15, {angle: 15})
            .to(0.15, {angle: 0})
            .delay(0.8)
            .union()
            .repeatForever()
            .start()
    }
}
