import {_decorator, Component, Label} from 'cc';
import {UserDataManager} from "db://assets/resources/common/scripts/configs/user_data";

const {ccclass, property} = _decorator;

@ccclass('my_local_ranking')
export class MyLocalRanking extends Component {
    @property({
        type: Label,
        tooltip: '地区排名'
    })
    labelRanking: Label = null;

    start() {
        this.locationRanking = UserDataManager.instance.userData.locationRanking
    }

    public set locationRanking(ranking: number) {
        this.labelRanking.string = ranking.toString()
    }
}
