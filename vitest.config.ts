import {defineConfig} from 'vitest/config';
import path from 'path';

export default defineConfig({
    resolve: {
        alias: {
            // Creator 的工程内导入别名 → 实际路径
            'db://assets': path.resolve(__dirname, 'assets'),
        },
    },
    test: {
        include: ['tests/**/*.test.ts'],
        environment: 'node',
    },
});
