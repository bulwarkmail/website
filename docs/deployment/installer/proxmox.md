---
title: Proxmox VE
description: "One command in the Proxmox VE node's shell creates a Bulwark VM from the release's image: what it asks, its flags, the VM it creates, cloud-init and snippets, errors, and the same by hand with qm."
edition: full
editionNote: "The Proxmox VM runs Bulwark (not Lite). For static files with no Node process, see Bulwark Lite."
---

# Proxmox VE

One command in the shell of a Proxmox VE node creates a VM from Bulwark's [VM image](/docs/deployment/installer/vm-image). It downloads the image for the node's processor, checks it against the release's checksums, creates the VM and starts it. The VM then sets itself up on its first start. It comes with Bulwark from 1.25 on.

Run it as root in the node's shell (the node > **Shell** in the web UI, or `ssh root@<node>`):

```bash
bash -c "$(curl -fsSL https://bulwarkmail.org/proxmox.sh)"
```

It needs Proxmox VE 7 or newer on amd64 or arm64, and about 4 GB free in `/var/tmp` for the download. It never touches an existing VM. When a step fails, it removes the VM it created in that run.

## What it asks

```text
VM id [120]:
Storages for VM disks: local local-lvm
Storage [local-lvm]:
Bridges: vmbr0
Bridge [vmbr0]:

Optional, for cloud-init. Left empty, the VM's console asks on the first start.
Hostname for the webmail (like webmail.example.com):
Your mail server's JMAP URL (like https://mail.example.com):
SSH public key file for the user admin:
```

Press Enter to take the value in brackets. The VM id defaults to the next free one, the storage to `local-lvm`, `local-zfs` or `local`, whichever takes VM disks, and the bridge to `vmbr0`.

The last three go to the VM through cloud-init. Leave them empty and the VM's console asks for the hostname and the JMAP URL on the first start. For a mail server with IMAP, leave the JMAP URL empty and answer `imap` on the VM's console. The SSH key can be a file such as `/root/.ssh/id_ed25519.pub` or the key line itself. Without a key, SSH stays off, see [SSH](/docs/deployment/installer/vm-image#ssh).

## Unattended runs

Pass the answers as flags after `proxmox.sh`:

```bash
bash -c "$(curl -fsSL https://bulwarkmail.org/proxmox.sh)" proxmox.sh \
  --vmid 120 --hostname webmail.example.com --jmap-url https://mail.example.com \
  --ssh-key /root/.ssh/id_ed25519.pub --yes
```

| Flag | Default | What it does |
| --- | --- | --- |
| `--vmid ID` | the next free id | The VM id, 100 or higher. |
| `--storage NAME` | `local-lvm`, `local-zfs` or `local` | The storage for the disk. It must take disk images. |
| `--bridge NAME` | `vmbr0` | The network bridge. |
| `--name NAME` | the hostname, or `bulwark` | The VM's name in Proxmox. |
| `--hostname NAME` | | The webmail's hostname, through cloud-init. |
| `--jmap-url URL` | | Your mail server's JMAP URL, through cloud-init. Needs a snippets storage, see below. |
| `--ssh-key FILE` | | A public key for the user `admin`, through cloud-init. |
| `--ip ADDRESS` | DHCP | A static IPv4 address with its prefix length, like `192.0.2.10/24`, through cloud-init. Needs `--gateway`. |
| `--gateway ADDRESS` | | The gateway for `--ip`. |
| `--dns ADDRESSES` | the node's | DNS servers for `--ip`, separated by spaces. |
| `--memory MB` | `2048` | Memory, at least 1024. |
| `--cores N` | `2` | CPU cores. |
| `--disk-size SIZE` | `20G` | The disk, at least `10G`. |
| `--version X` | the latest | Create the VM from release X. |
| `--start`, `--no-start` | start | Start the VM once it is created. |
| `--yes` | | Ask nothing and take the defaults for everything not given. |

`--help` prints the flags.

## What it creates

| Part | Setting |
| --- | --- |
| Machine | q35 with SeaBIOS and the CPU type `x86-64-v2-AES` on amd64; `virt` with UEFI (OVMF), an EFI disk and the host CPU on arm64 |
| Disk | The image, imported into the storage as `scsi0` on VirtIO SCSI single, with discard, SSD emulation and an IO thread, grown to `--disk-size` |
| Network | VirtIO on the bridge |
| Console | A serial port as the display, so the web UI's **Console** and `qm terminal` show the first start |
| Guest agent | On. The image runs the QEMU guest agent, so Proxmox shows the VM's addresses. |
| cloud-init | A cloud-init drive with the user `admin`, the SSH key, the hostname, and DHCP with IPv6 autoconfiguration or the address from `--ip`, only when you gave a hostname, JMAP URL, key or address. Without it, the console asks for the network when there is no DHCP. |
| Other | Starts with the node, tagged `bulwark` |

The hostname reaches the VM as the VM's name: Proxmox's cloud-init passes the VM name as the machine's hostname. With another `--name`, the hostname goes into the snippet instead, see [below](#the-jmap-url-and-snippets).

On a bridge without DHCP, give the address:

```bash
bash -c "$(curl -fsSL https://bulwarkmail.org/proxmox.sh)" proxmox.sh --hostname webmail.example.com --ip 192.0.2.10/24 --gateway 192.0.2.1 --yes
```

Without `--ip` the VM's console asks for the address on the first start.

At the end it prints the VM's address, which the guest agent reports once the VM is up:

```text
VM 120 (webmail.example.com) is ready.
Its console shows the first start: the web UI > VM 120 > Console, or `qm terminal 120` (Ctrl+O leaves it).
The first start installs updates and the webmail; then point webmail.example.com at the VM's address.
The VM's address: 192.0.2.10
The webmail will be at https://webmail.example.com once that name points at 192.0.2.10.
```

Follow the [first start](/docs/deployment/installer/vm-image#the-first-start) on the console. It ends with the setup link, which also stays above the console's login prompt.

## The JMAP URL and snippets

Proxmox's own cloud-init settings have no field for the JMAP URL. The command writes it into a small cloud-init file, `snippets/bulwark-<vmid>.yaml`, on the first active storage that takes snippets, and attaches it to the VM as vendor data.

The hostname goes the same way when you gave the VM another name with `--name`.

Proxmox's storages take no snippets until you allow it. Without one, the command says so and leaves the JMAP URL out; the VM's console asks for it on the first start:

```text
Note: no storage takes snippets, so the JMAP URL can't go through cloud-init; the VM's console asks for it.
```

To allow snippets on the `local` storage: **Datacenter > Storage > local > Edit**, and add **Snippets** under **Content**. Or in the shell:

```bash
pvesm set local --content iso,vztmpl,backup,snippets
```

Keep the content types the storage already has in that list; `pvesm status` and `cat /etc/pve/storage.cfg` show them.

## Errors

The command stops with `bulwark proxmox:` and the reason. Nothing stays behind: a VM it created in that run is removed again.

| Message | What to do |
| --- | --- |
| run this as root in the Proxmox VE node's shell | Run it as root on the node itself, not in a VM or container. |
| this is not a Proxmox VE node (qm is missing) | Run it in the shell of a Proxmox VE node. |
| Proxmox VE … is too old | Update the node to Proxmox VE 8 or 9. |
| this node is …; the image is for amd64 and arm64 | There is no image for this processor. |
| VM id … is taken | Pick a free id, or leave `--vmid` out. |
| no active storage on this node takes VM disks | Add one under **Datacenter > Storage** with the content type **Disk image**. |
| storage … does not take VM disks or is not active | Pick one of the storages the message lists. |
| there is no bridge … on this node | Pick one of the bridges the message lists, or add one under the node > **System > Network**. |
| storage … has … GB free, the VM's disk needs … | Pick another storage or a smaller `--disk-size`. |
| --ip needs --gateway | Give both, like `--ip 192.0.2.10/24 --gateway 192.0.2.1`. |
| /var/tmp has … MB free; the download needs about 4 GB | Free some space there, or run it with `TMPDIR` set to a directory with room. |
| could not download …/SHA256SUMS | Check the node's internet access, and with `--version` that the release exists. |
| the release has no machine image for … | The release is older than 1.25. Leave `--version` out or pick a newer one. |
| could not check the signature of … | The GitHub CLI couldn't get the keys: the node is offline, a firewall is in the way or there is a rate limit. Allow the hosts the message names and run it again. |
| --version is a release like 1.25.0 | Give a release number. |
| the checksum of … does not match SHA256SUMS | The download is broken or was changed. Run the command again. |
| … is not a hostname / JMAP server URL / SSH public key | Correct the value; the message shows an example. |

## Removing the VM

In the web UI: VM > **More > Remove**. Or in the shell:

```bash
qm stop 120
qm destroy 120 --purge 1 --destroy-unreferenced-disks 1
rm -f /var/lib/vz/snippets/bulwark-120.yaml
```

The snippet with the JMAP URL stays when the VM goes; the last line removes it from the `local` storage. On another storage, `pvesm path <storage>:snippets/bulwark-120.yaml` shows where it is.

## By hand with qm

The same steps without the script, for an amd64 node. Download the image and the checksums, and check them:

```bash
v=1.26.4
cd /var/tmp
curl -fLO https://github.com/bulwarkmail/webmail/releases/download/$v/bulwark-webmail-$v-amd64.qcow2
curl -fLO https://github.com/bulwarkmail/webmail/releases/download/$v/SHA256SUMS
sha256sum -c --ignore-missing SHA256SUMS
```

Create the VM, import the disk and grow it:

```bash
qm create 120 --name webmail.example.com --ostype l26 --cores 2 --memory 2048 \
  --machine q35 --bios seabios --cpu x86-64-v2-AES \
  --scsihw virtio-scsi-single --net0 virtio,bridge=vmbr0 \
  --serial0 socket --vga serial0 --agent enabled=1 --onboot 1 --tags bulwark
qm set 120 --scsi0 local-lvm:0,import-from=/var/tmp/bulwark-webmail-$v-amd64.qcow2,discard=on,ssd=1,iothread=1
qm set 120 --boot order=scsi0
qm disk resize 120 scsi0 20G
```

Add cloud-init with your key, and the JMAP URL as a snippet on the `local` storage (with [snippets allowed](#the-jmap-url-and-snippets)):

```bash
qm set 120 --ide2 local-lvm:cloudinit --ipconfig0 ip=dhcp,ip6=auto --ciuser admin \
  --sshkeys /root/.ssh/id_ed25519.pub
mkdir -p /var/lib/vz/snippets
cat > /var/lib/vz/snippets/bulwark-120.yaml <<'EOF'
#cloud-config
write_files:
  - path: /etc/bulwark/firstboot.json
    permissions: "0644"
    content: |
      {"jmapUrl": "https://mail.example.com"}
EOF
qm set 120 --cicustom vendor=local:snippets/bulwark-120.yaml
qm start 120
rm /var/tmp/bulwark-webmail-$v-amd64.qcow2
```

Leave the cloud-init lines out to answer everything on the console. [firstboot.json](/docs/deployment/installer/vm-image#firstbootjson) takes more keys than the JMAP URL. On Proxmox VE 7, `qm resize` replaces `qm disk resize`. Proxmox VE 7.0 and 7.1 have no `import-from`: import with `qm importdisk 120 <image> local-lvm` and attach the disk it names with `qm set 120 --scsi0 <disk>,discard=on,ssd=1,iothread=1`.
