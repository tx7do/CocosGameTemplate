import {_decorator, Component, Prefab} from 'cc';

import {VirtualGridList} from "db://assets/resources/libs/virtual_grid_list/virtual_grid_list";
import GameItemManager from "db://assets/resources/common/scripts/configs/game_list";

const {ccclass, property} = _decorator;

@ccclass('game_list')
export class game_list extends Component {
    @property(VirtualGridList)
    protected gridList: VirtualGridList = null;

    @property(Prefab)
    protected itemTemplate: Prefab = null;

    async start() {
        await GameItemManager.instance.loadGames()
        // 预制里的 gridList 引用未接线，运行时从子节点兜底查找
        if (!this.gridList) {
            this.gridList = this.node.getComponentInChildren(VirtualGridList);
        }
        this.initGridList();
        this.showList();
    }

    async onLoad() {
    }

    initGridList() {
        if (this.gridList) {
            this.gridList.initGridList(this.itemTemplate, 'game_item', {
                paddingTop: 10,
                paddingBottom: 100,
                spacingY: 5,
                emptyTip: '什么也没有啊',
                columnNum: 0,
                useVirtualLayout: true
            });

            // this.gridList.addScrollToBottomEventHandler(this._nextPage, this);
            // this.gridList.addSelectOneItemEventHandler(this._onSelectOneItem, this);
        }
    }

    protected showList() {
        if (this.gridList) {
            this.gridList.appendItemsToDisplayList(GameItemManager.instance.getGames);
        }
    }

    public scrollToTop() {
        if (this.gridList) {
            this.gridList.scrollToTop();
        }
    }
}
