import {_decorator, Component, Node, Button} from 'cc';

const {ccclass, property} = _decorator;

@ccclass('switch_button')
export class SwitchButton extends Component {
    @property(Node)
    On: Node = null;

    @property(Node)
    Off: Node = null;

    @property
    CheckStatus: boolean = false;

    onLoad() {
        this.handleSwitch();

        this.node.on(Node.EventType.TOUCH_END, () => {
            this.CheckStatus = !this.CheckStatus;
            this.handleSwitch();
        }, this)
    }

    handleSwitch() {
        if (this.CheckStatus) {
            this.On.active = true;
            this.Off.active = false;
        } else {
            this.On.active = false;
            this.Off.active = true;
        }
        this.node.emit(Button.EventType.CLICK, this.CheckStatus);
    }

    public setCheckStatus(check: boolean) {
        this.CheckStatus = check;
        this.handleSwitch();
    }

    public isChecked(): boolean {
        return this.CheckStatus;
    }
}


