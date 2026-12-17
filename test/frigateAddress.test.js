import assert from 'node:assert';
import { getHostname, isLocalHostname, pickHostAddress, replaceHostname } from '../build/lib/frigateAddress.js';

const ipv4 = (address, netmask, internal = false) => ({ address, netmask, family: 'IPv4', internal, mac: '', cidr: null });
const ipv6 = address => ({ address, netmask: 'ffff:ffff:ffff:ffff::', family: 'IPv6', internal: false, mac: '', cidr: null, scopeid: 0 });

/** Like a Raspberry Pi with Frigate in Docker and Tailscale */
const FRIGATE_HOST = {
    lo: [ipv4('127.0.0.1', '255.0.0.0', true)],
    eth0: [ipv4('192.168.1.187', '255.255.255.0'), ipv6('fd00::480')],
    tailscale0: [ipv4('100.80.1.2', '255.255.255.255')],
    'br-a9428a30bfff': [ipv4('172.19.0.1', '255.255.0.0')],
    docker0: [ipv4('172.17.0.1', '255.255.0.0')],
};

describe('frigateAddress', () => {
    describe('isLocalHostname', () => {
        it('knows the wildcards and the loopback addresses', () => {
            for (const name of ['', 'localhost', 'LOCALHOST', '0.0.0.0', '::', '[::]', '::1', '[::1]', '127.0.0.1', '127.1.2.3']) {
                assert.ok(isLocalHostname(name), name);
            }
        });

        it('leaves real addresses and names alone', () => {
            for (const name of ['192.168.1.187', 'frigate', 'frigate.local', '[fd00::1]', '1270.0.0.1', '10.127.0.1']) {
                assert.strictEqual(isLocalHostname(name), false, name);
            }
        });
    });

    describe('pickHostAddress', () => {
        it('takes the address in a subnet of this machine, not a Docker bridge', () => {
            const own = {
                lo: [ipv4('127.0.0.1', '255.0.0.0', true)],
                docker0: [ipv4('172.17.0.1', '255.255.0.0')],
                eth0: [ipv4('192.168.1.129', '255.255.255.0')],
            };
            assert.strictEqual(pickHostAddress(FRIGATE_HOST, undefined, own), '192.168.1.187');
        });

        it('takes the first real address without a subnet in common', () => {
            const own = { eth0: [ipv4('10.0.0.5', '255.255.255.0')] };
            assert.strictEqual(pickHostAddress(FRIGATE_HOST, undefined, own), '192.168.1.187');
        });

        it('falls back to common.address of an old host object', () => {
            const own = { eth0: [ipv4('10.0.0.5', '255.255.255.0')] };
            assert.strictEqual(pickHostAddress(undefined, ['fd00::480', '127.0.0.1', '192.168.1.187'], own), '192.168.1.187');
            assert.strictEqual(pickHostAddress(undefined, ['fd00::480'], own), '');
            assert.strictEqual(pickHostAddress(undefined, undefined, own), '');
        });
    });

    describe('replaceHostname', () => {
        it('changes only the host name', () => {
            assert.strictEqual(replaceHostname('http://0.0.0.0:5000', '192.168.1.187'), 'http://192.168.1.187:5000');
            assert.strictEqual(replaceHostname('https://localhost:8971/', '192.168.1.187'), 'https://192.168.1.187:8971/');
            assert.strictEqual(replaceHostname('http://[::]:5000', '192.168.1.187'), 'http://192.168.1.187:5000');
            assert.strictEqual(replaceHostname('http://localhost/frigate', '10.0.0.2'), 'http://10.0.0.2/frigate');
        });

        it('reads the host name of a URL', () => {
            assert.strictEqual(getHostname('http://0.0.0.0:5000'), '0.0.0.0');
            assert.strictEqual(getHostname('http://[::1]:5000'), '[::1]');
            assert.strictEqual(getHostname('not a url'), null);
        });
    });
});
