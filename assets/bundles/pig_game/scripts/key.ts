import {_decorator, Component, Node} from 'cc';

const {ccclass, property} = _decorator;

@ccclass('key')
export class Key extends Component {
    @property([Node])
    keys: Node[] = new Array(4);

    private _keyIndex = 1;

    public get keyIndex() {
        return this._keyIndex;
    }

    public set keyIndex(index: number) {
        this._keyIndex = index;

        for (let i = 0; i < this.keys.length; i++) {
            this.keys[i].active = (index - 1) == i;
        }
    }

    start() {

    }
}
