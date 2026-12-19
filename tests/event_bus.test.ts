import {describe, expect, it, beforeEach} from 'vitest';
import {EventBus} from '../assets/resources/libs/utils/event_bus';

describe('EventBus（事件总线）', () => {
    beforeEach(() => {
        EventBus.instance.clear();
    });

    it('on + emit 收到 payload', () => {
        let got: any = null;
        EventBus.instance.on('t:a', (p) => {
            got = p;
        });
        EventBus.instance.emit('t:a', {n: 1});
        expect(got).toEqual({n: 1});
    });

    it('target 绑定：this 指向正确', () => {
        const obj = {v: 5, handler(p: number) {
            this.v = p;
        }};
        EventBus.instance.on('t:b', obj.handler, obj);
        EventBus.instance.emit('t:b', 9);
        expect(obj.v).toBe(9);
    });

    it('off 取消后不再收到', () => {
        let n = 0;
        const fn = () => n++;
        EventBus.instance.on('t:c', fn);
        EventBus.instance.emit('t:c');
        EventBus.instance.off('t:c', fn);
        EventBus.instance.emit('t:c');
        expect(n).toBe(1);
    });

    it('once 只触发一次', () => {
        let n = 0;
        EventBus.instance.once('t:d', () => n++);
        EventBus.instance.emit('t:d');
        EventBus.instance.emit('t:d');
        expect(n).toBe(1);
    });

    it('同 handler+target 去重', () => {
        const obj = {fn: () => {}};
        EventBus.instance.on('t:e', obj.fn, obj);
        EventBus.instance.on('t:e', obj.fn, obj);
        expect(EventBus.instance.emit('t:e')).toBeUndefined();
    });

    it('handler 抛错不影响其它 handler', () => {
        let ok = false;
        EventBus.instance.on('t:f', () => {
            throw new Error('boom');
        });
        EventBus.instance.on('t:f', () => {
            ok = true;
        });
        expect(() => EventBus.instance.emit('t:f')).not.toThrow();
        expect(ok).toBe(true);
    });

    it('clear 清空指定事件', () => {
        let n = 0;
        EventBus.instance.on('t:g', () => n++);
        EventBus.instance.on('t:h', () => n++);
        EventBus.instance.clear('t:g');
        EventBus.instance.emit('t:g');
        EventBus.instance.emit('t:h');
        expect(n).toBe(1);
    });
});
