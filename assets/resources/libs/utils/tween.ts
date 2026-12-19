import {
    math,
    Node,
    tween,
} from 'cc';

export default class TweenUtils {
    static showModal(node: Node) {
        node.setScale(0, 0);
        return tween(node).to(0.2, {scale: math.v3(1, 1, 1)}, {easing: "backOut"})
    }
}
