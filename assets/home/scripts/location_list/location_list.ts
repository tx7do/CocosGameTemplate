import {_decorator, Component, Prefab} from 'cc';
import {VirtualGridList} from "db://assets/resources/libs/virtual_grid_list/virtual_grid_list";
import LocationItemManager from "db://assets/resources/common/scripts/configs/location_list";

const {ccclass, property} = _decorator;

@ccclass('location_list')
export class location_list extends Component {
    @property(VirtualGridList)
    protected gridList: VirtualGridList = null;

    @property(Prefab)
    protected itemTemplate: Prefab = null;

    async start() {
        await LocationItemManager.instance.loadConfig()
        this.initGridList();
        this.showList();
    }

    async onLoad() {
    }

    initGridList() {
        if (this.gridList) {
            this.gridList.initGridList(this.itemTemplate, 'location_item', {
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
            this.gridList.appendItemsToDisplayList(LocationItemManager.instance.getLocations);
        }
    }

    public scrollToTop() {
        if (this.gridList) {

            this.gridList.scrollToTop();
        }
    }
}
