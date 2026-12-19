import {_decorator, Component, Prefab} from 'cc';
import {VirtualGridList} from "db://assets/resources/libs/virtual_grid_list/virtual_grid_list";
import RankingItemManager from "db://assets/resources/common/scripts/configs/ranking_list";

const {ccclass, property} = _decorator;

@ccclass('ranking_list')
export class RankingList extends Component {
    @property(VirtualGridList)
    protected gridList: VirtualGridList = null;

    @property(Prefab)
    protected itemTemplate: Prefab = null;

    protected async start() {
    }

    protected async onLoad() {
        await RankingItemManager.instance.loadConfig();
        // 预制里 gridList 引用断链，运行时从子节点兜底查找
        if (!this.gridList) {
            this.gridList = this.node.getComponentInChildren(VirtualGridList);
        }
        this.initGridList();
        this.showList();
    }

    protected initGridList() {
        if (this.gridList) {
            this.gridList.initGridList(this.itemTemplate, 'ranking_item', {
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

    public showList() {
        if (this.gridList) {
            this.gridList.appendItemsToDisplayList(RankingItemManager.instance.getRankings);
        }
        // this.scrollToTop();
    }

    public scrollToTop() {
        if (this.gridList) {
            this.gridList.scrollToFixedPosition(0, 0.1);
        }
    }
}
