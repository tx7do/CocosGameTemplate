import {_decorator, Component, tween} from 'cc';

const {ccclass} = _decorator;

@ccclass('top_button')
export class top_button extends Component {
    start() {
        tween(this.node)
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
