import {_decorator, Component, Label} from 'cc';
import Maths from "db://assets/resources/libs/utils/maths";

const {ccclass, property} = _decorator;

const LEVEL_TIPS: string[] = [
    "卡住了？试试将某只动物翻转一下吧！",
    "动物实在太多了？试试召唤UFO吧！",
    "谨慎走好每一步，动物可不会开倒车哦！",
    '你可有寻找到宝藏吗？就在"更多玩法"。',
    "金币可够？快去换上炫酷皮肤吧！",
    "将动物翻转两次后，天空中会出现飞鸡！",
    "通关一次，登上华丽的舞台嗨翻天！"
];

@ccclass('tips')
export class tips extends Component {
    @property(Label)
    labelTips: Label = null;

    start() {
        this.changeTips();
    }

    changeTips() {
        this.labelTips.string = "小技巧：" + Maths.getArrayRandomElement(LEVEL_TIPS);
    }
}
