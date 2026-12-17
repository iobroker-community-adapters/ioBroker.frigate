/**
 * The Frigate address of the instance settings is seen from the host of the frigate instance: Frigate in Docker is
 * published on 0.0.0.0, and a Frigate next to ioBroker is usually at localhost:5000. The web extension runs in
 * ioBroker.web, which may live on another host of a multihost system, where such an address names the wrong
 * machine. There it is replaced by an address of the host of the instance.
 */
import type { NetworkInterfaceInfo } from 'node:os';

/** The result of `os.networkInterfaces()`, also as the host object keeps it in `native.hardware` */
export type NetworkInterfaces = NodeJS.Dict<NetworkInterfaceInfo[]>;

/** Bridges of Docker, libvirt, LXC, Kubernetes and Hyper-V have the same addresses on many machines and join none */
const VIRTUAL_INTERFACE =
    /^(docker|br-|veth|virbr|vnet|lxc|lxd|cni|flannel|kube|podman|cali|weave|vmnet|vboxnet|vEthernet)/i;

const IPV4 = /^\d{1,3}(\.\d{1,3}){3}$/;

function ipv4ToInt(ip: string): number {
    return ip.split('.').reduce((acc, octet) => ((acc << 8) | parseInt(octet, 10)) >>> 0, 0) >>> 0;
}

/**
 * Whether a host name only means "this machine": a wildcard to bind to or a loopback address.
 *
 * @param hostname host name of a URL, IPv6 with or without brackets
 */
export function isLocalHostname(hostname: string): boolean {
    const name = hostname.replace(/^\[(.*)\]$/, '$1').toLowerCase();
    return (
        name === '' ||
        name === 'localhost' ||
        name === '0.0.0.0' ||
        name === '::' ||
        name === '::1' ||
        /^127(\.\d{1,3}){3}$/.test(name)
    );
}

/** The IPv4 addresses of the real network interfaces, in the order of the interfaces */
function realIPv4(interfaces: NetworkInterfaces | undefined): NetworkInterfaceInfo[] {
    const result: NetworkInterfaceInfo[] = [];
    for (const [name, infos] of Object.entries(interfaces || {})) {
        if (VIRTUAL_INTERFACE.test(name)) {
            continue;
        }
        for (const info of infos || []) {
            if (info.family === 'IPv4' && !info.internal && IPV4.test(info.address) && IPV4.test(info.netmask)) {
                result.push(info);
            }
        }
    }
    return result;
}

/**
 * Pick the address under which this machine reaches another host: one of its addresses in a subnet of ours,
 * otherwise its first real address.
 *
 * @param theirs network interfaces of the other host, from `native.hardware.networkInterfaces` of its host object
 * @param theirAddresses `common.address` of its host object, for host objects without interfaces
 * @param ours network interfaces of this machine
 * @returns an IPv4 address, or '' if the other host has none
 */
export function pickHostAddress(
    theirs: NetworkInterfaces | undefined,
    theirAddresses: string[] | undefined,
    ours: NetworkInterfaces,
): string {
    const candidates = realIPv4(theirs);
    for (const own of realIPv4(ours)) {
        const mask = ipv4ToInt(own.netmask);
        const subnet = ipv4ToInt(own.address) & mask;
        const match = candidates.find(other => (ipv4ToInt(other.address) & mask) === subnet);
        if (match) {
            return match.address;
        }
    }
    if (candidates.length) {
        // Routed or over a VPN: no subnet in common
        return candidates[0].address;
    }
    return theirAddresses?.find(address => IPV4.test(address) && !isLocalHostname(address)) || '';
}

/**
 * The host name of a URL, or null if it is not a URL.
 *
 * @param url e.g. http://0.0.0.0:5000
 */
export function getHostname(url: string): string | null {
    try {
        return new URL(url).hostname;
    } catch {
        return null;
    }
}

/**
 * Replace the host name of a URL and keep everything else, also the missing slash at the end.
 *
 * @param url e.g. http://0.0.0.0:5000
 * @param hostname the new host name
 */
export function replaceHostname(url: string, hostname: string): string {
    const parsed = new URL(url);
    parsed.hostname = hostname;
    const result = parsed.toString();
    return !url.endsWith('/') && result.endsWith('/') ? result.slice(0, -1) : result;
}
