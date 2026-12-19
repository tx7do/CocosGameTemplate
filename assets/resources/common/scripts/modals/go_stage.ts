import {_decorator, Component, Label, Node, tween} from 'cc';

const {ccclass, property} = _decorator;

@ccclass('go_stage')
export class GoStage extends Component {
    @property(Label)
    labelTeamName: Label = null;

    @property(Node)
    light: Node = null;

    start() {
        // tween(this.light).to(0.1, {angle: 360}).to(0.1, {angle: 0}).repeatForever().start()
    }

    setTeamName(name: string) {
        this.labelTeamName.string = name;
    }
}
