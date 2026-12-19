import {_decorator, Component, Prefab} from 'cc';

import {VirtualGridList} from "db://assets/resources/libs/virtual_grid_list/virtual_grid_list";
import SkinItemManager from "db://assets/resources/common/scripts/configs/skin_list";

const {ccclass, property} = _decorator;

@ccclass('skin_list')
export class SkinList extends Component {
    @property(VirtualGridList)
    protected gridList: VirtualGridList = null;

    @property(Prefab)
    protected itemTemplate: Prefab = null;

    async start() {
        await SkinItemManager.instance.loadConfig();
        this.initGridList();
        this.showList();
    }

    initGridList() {
        if (this.gridList) {
            this.gridList.initGridList(this.itemTemplate, 'skin_item', {
                paddingTop: 10,
                paddingBottom: 100,
                spacingX: 35,
                spacingY: 15,
                emptyTip: '什么也没有啊',
                columnNum: 2,
                useVirtualLayout: true
            });
            // this.gridList.addScrollToBottomEventHandler(this._nextPage, this);
            // this.gridList.addSelectOneItemEventHandler(this._onSelectOneItem, this);
        }
    }

    protected showList() {
        if (this.gridList) {
            this.gridList.appendItemsToDisplayList(SkinItemManager.instance.getSkins);
        }
    }

    public scrollToTop() {
        if (this.gridList) {
            this.gridList.scrollToTop();
        }
    }
}
