---
title: The VM image
description: "Bulwark as a ready VM image for KVM, Proxmox, VirtualBox, VMware and Hyper-V: which file to take, the first start on the console or through cloud-init, SSH, and disk size."
edition: full
editionNote: "The VM image runs Bulwark (not Lite). For static files with no Node process, see Bulwark Lite."
---

# The VM image

Each release from 1.25 on comes with a VM image: Debian 13 with Bulwark set up by the same [installer](/docs/deployment/installer). Import it, start it, answer two questions on the console or pass them through cloud-init, and the webmail runs with HTTPS and [automatic updates](/docs/deployment/updates). The image holds the webmail only, not a mail server: you point it at a [Stalwart](/docs/getting-started/stalwart-setup) you already run, or at a [mail server with IMAP](/docs/imap-proxy).

On Proxmox VE, one command on the host does the download and the import for you, see [Proxmox VE](/docs/deployment/installer/proxmox).

## Which file

The files are on the [latest release](https://github.com/bulwarkmail/webmail/releases/latest). Their names carry the version, such as `bulwark-webmail-1.26.4-amd64.qcow2`.

| File | For |
| --- | --- |
| `bulwark-webmail-<version>-amd64.qcow2` | Proxmox VE, KVM with libvirt, OpenStack and other clouds that take qcow2 |
| `bulwark-webmail-<version>-arm64.qcow2` | The same on arm64 hosts. It boots with UEFI only. |
| `bulwark-webmail-<version>-amd64.ova` | VirtualBox, and VMware ([untested](#vmware)): 2 CPUs, 2 GB of memory, a SATA disk, an e1000 network adapter, BIOS boot |
| `bulwark-webmail-<version>-amd64.vhdx.zip` | Hyper-V generation 2. Unzip it first. |

The machine needs 1 GB of memory or more (2 GB is the default everywhere) and a disk of 20 GB. The image's own disk is 6 GB, which is too small for Bulwark's updates and backups: grow it before the first start, see [Disk size](#disk-size).

No image has a password or a key in it. Nobody can log in until you set one, see [SSH](#ssh).

## Verifying the download

`SHA256SUMS` on the release lists every file's checksum:

```bash
v=1.26.4
gh release download $v -R bulwarkmail/webmail -p "bulwark-webmail-$v-amd64.qcow2" -p SHA256SUMS
sha256sum -c --ignore-missing SHA256SUMS
```

Each image also has a build provenance attestation, which shows that the release workflow in `bulwarkmail/webmail` built it. Check it with the [GitHub CLI](https://cli.github.com/):

```bash
gh attestation verify bulwark-webmail-1.26.4-amd64.qcow2 --repo bulwarkmail/webmail --source-ref refs/tags/1.26.4
```

For the Hyper-V file, verify the `.vhdx.zip` before you unzip it.

## The first start

The first start runs once and takes a few minutes. Until it is through, the machine serves nothing and the console shows no login prompt. Open the VM's console to follow it; the questions appear on the screen and on the serial console at the same time, and the first answer counts.

```text
Bulwark Webmail 1.26.4: first start of this machine

ok    new SSH host keys
This machine needs a few answers before it serves the webmail.
```

In order, it:

1. creates the machine's own SSH host keys and machine-id, so no two machines from the image share them,
2. grows the root partition and its file system to the size of the disk,
3. takes the answers from cloud-init and `/etc/bulwark/firstboot.json`, and asks on the console for the rest,
4. installs the operating system's security updates, and reboots when they need it,
5. asks the version server whether a newer webmail than the one in the image exists, and installs that one instead,
6. runs the installer with the answers.

When a step fails, the console shows `FAIL` with the reason and tries again after you press Enter, or after a minute. After a reboot or a crash it continues with the first step not done.

### What the console asks

Without cloud-init, the console asks:

```text
Hostname for the webmail (like webmail.example.com):
Network: dhcp or static [dhcp]:
With another mail server than Stalwart (Dovecot, mailcow, a hosting provider), answer imap.
Your mail server's JMAP URL (like https://mail.example.com):
```

- **Hostname**: the name the webmail is served on. Behind your own proxy (`"proxy": "local"`) it isn't asked.
- **Network** is only asked when cloud-init didn't configure it. Press Enter for DHCP. `static` asks for the interface (when there is more than one), the address with prefix length such as `192.0.2.10/24`, the gateway and the DNS servers, and applies them right away.
- **JMAP URL**: the console checks it from the machine before it goes on, like the installer does. A pasted `/.well-known/jmap` at the end is dropped. With another mail server than Stalwart, answer `imap`. You then enter the mail server in the setup wizard.

Then it offers SSH:

```text
SSH is off. It stays off unless you set a password or a key for the user admin.
Type p for a password, k to paste an SSH key, Enter to skip:
```

A password needs at least 10 characters and is asked twice. A key is one line, such as `ssh-ed25519 AAAA... you@laptop`.

While the console waits for an answer, you can write `/etc/bulwark/firstboot.json` over SSH instead (when cloud-init gave you a key). The console notices the file and reads it.

### Updates before the webmail starts

The first start installs the security updates before anything is served, so a machine made from an older image doesn't go online with old packages. When the image's webmail isn't the newest release, it installs the newest one instead.

Without internet, it tries again every 15 seconds for 10 minutes from the first try (`updateWait`), counted across reboots. Then it starts the webmail from the image as it is and says so on the console. `sudo bulwark status` shows the note until the updater's first successful check; from then on [updates](/docs/deployment/updates) run as on any installer machine.

### When it is done

The console prints the address and the setup link, the same as the installer:

```text
Bulwark Webmail 1.26.4 runs at https://webmail.example.com

Finish the setup in your browser (the link works for one hour):

  https://webmail.example.com/setup#token=…
```

Open the link to set the admin password in the [setup wizard](/docs/getting-started/installation#the-setup-wizard). The address stays above the console's login prompt after every start, with the machine's IP address, and so does the setup link while the wizard is still open. It is refreshed every 10 minutes, so a new link shows there when the old one ran out. From 1.26, only root can read the file behind that text.

Point the hostname's A (and AAAA) record at the machine before the first start, or answer `s` when the DNS check fails:

```text
Type r to check again, e to change the answers, s to skip the DNS check [r]:
```

`e` asks for the hostname and the JMAP URL again.

## Answering with cloud-init

Every cloud and most hypervisors pass cloud-init data, and the image takes its answers from it. Hostname and network come from cloud-init's own keys, the SSH key goes to the user `admin`, and the JMAP URL goes into `/etc/bulwark/firstboot.json` with `write_files`. With all of it given, the console asks nothing.

```yaml
#cloud-config
hostname: mail
fqdn: webmail.example.com
ssh_authorized_keys:
  - ssh-ed25519 AAAA... you@laptop
write_files:
  - path: /etc/bulwark/firstboot.json
    permissions: "0644"
    content: |
      {"jmapUrl": "https://mail.example.com"}
```

The hostname for the webmail is cloud-init's `fqdn`, or its `hostname` when that has a dot. Without either, the console asks.

### firstboot.json

Every key is optional. An unknown key or a wrong value makes the console show what is wrong and ask instead.

| Key | Default | What it does |
| --- | --- | --- |
| `jmapUrl` | | Your mail server's JMAP URL. Without it, the console asks. |
| `mailServer` | `stalwart` | `other` for a mail server with IMAP. The mail proxy is installed too, and `jmapUrl` isn't needed. |
| `hostname` | cloud-init's `fqdn` | The name the webmail is served on, when it differs from the machine's name. |
| `proxy` | `caddy` | `local` puts the machine behind your own proxy, like the installer's `--no-caddy`: the webmail answers on `http://127.0.0.1:3000` and no hostname is needed. |
| `trustedProxies` | | The addresses of your own proxy when it runs on another machine, such as `["10.0.0.5"]`, like the installer's [`--trusted-proxy`](/docs/deployment/installer#a-proxy-on-another-machine). Needs `"proxy": "local"` and an image after 1.26.4. |
| `email` | | Contact address for Let's Encrypt. |
| `channel` | `stable` | The [update channel](/docs/deployment/updates#channels): `stable`, `beta` or `off`. |
| `version` | the newest release | Install this webmail version, such as `1.26.4`, instead of the newest. Any version but the image's own needs internet: without it, the first start shows `FAIL` and tries again every minute. |
| `skipDnsCheck` | `false` | Don't check that the hostname points at this machine. |
| `updateWait` | `600` | Seconds to wait for the internet before starting without updates, 0 to 86400. |

## SSH

SSH is off on a new machine, and port 22 is closed in the firewall. It turns on when an account can log in:

- cloud-init gave a key (`ssh_authorized_keys`) or a password, or
- you set a password or a key for `admin` on the console.

The user is `admin`, and it may use `sudo`:

```bash
ssh admin@webmail.example.com
```

When you skip SSH on the console and cloud-init gave no key, the machine has no login at all. The webmail and its admin console work as usual, and updates run by themselves.

## Importing it

### KVM and libvirt

Copy the image to the libvirt storage, grow it and import it. `--cloud-init` takes the user-data above:

```bash
cp bulwark-webmail-1.26.4-amd64.qcow2 /var/lib/libvirt/images/bulwark.qcow2
qemu-img resize /var/lib/libvirt/images/bulwark.qcow2 20G
virt-install --name bulwark --memory 2048 --vcpus 2 --import \
  --disk /var/lib/libvirt/images/bulwark.qcow2,bus=virtio \
  --network network=default,model=virtio --os-variant linux2022 \
  --graphics none --cloud-init user-data=user-data.yaml
```

Leave `--cloud-init` out to answer on the console; `--graphics none` puts you on the serial console, where the questions appear. On arm64, add `--boot uefi`.

### VirtualBox

**File > Import Appliance**, pick the `.ova` and tick **Import hard drives as VDI**. Then grow the disk to 20 GB in **Tools > Media** and start the machine. Its window shows the console.

The network adapter is a bridged adapter, so the machine gets an address on your network. On a host with several network interfaces, check under **Settings > Network** that it is bridged to the right one.

### VMware

The `.ova` is tested in VirtualBox. It is untested in VMware: please report whether it works in [issue #2270](https://github.com/bulwarkmail/webmail/issues/2270), with your VMware product and version.

On ESXi, **Create / Register VM > Deploy a virtual machine from an OVF or OVA file**. In Workstation, **File > Open** the `.ova`. Before the first start, set **Hard disk 1** to 20 GB in the machine's settings.

### Hyper-V

Unzip the `.vhdx.zip` and create a generation 2 machine with the disk. Secure Boot needs the **Microsoft UEFI Certificate Authority** template, not the default Windows one:

```powershell
Expand-Archive bulwark-webmail-1.26.4-amd64.vhdx.zip -DestinationPath C:\VMs
Resize-VHD -Path C:\VMs\bulwark-webmail-1.26.4-amd64.vhdx -SizeBytes 20GB
New-VM -Name bulwark -Generation 2 -MemoryStartupBytes 2GB -SwitchName "Default Switch" `
  -VHDPath C:\VMs\bulwark-webmail-1.26.4-amd64.vhdx
Set-VMProcessor -VMName bulwark -Count 2
Set-VMFirmware -VMName bulwark -SecureBootTemplate MicrosoftUEFICertificateAuthority
Start-VM bulwark
```

`New-VM` gives the machine one CPU, so `Set-VMProcessor` sets two. `Default Switch` exists on Windows 10 and 11 only. On Windows Server, put in the name of an external virtual switch. In Hyper-V Manager, the template is under **Settings > Security > Template**. With the default Windows template the machine doesn't start, and its screen says "The signed image's hash is not allowed (DB)".

Connect to the machine to answer on its console. Its IP address shows there and above the login prompt. Hyper-V Manager shows it too, under **Networking**, once the machine is up.

## Disk size

The first start grows the root file system to the size of the disk. Give the machine 20 GB before it starts: Bulwark needs about 4 GB free for Docker, a second webmail image during updates, and backups.

To grow the disk later, grow it in the hypervisor and reboot the machine. When `df -h /` doesn't show the new size, grow the partition and the file system by hand (the disk is `/dev/vda` on KVM with virtio, `/dev/sda` on most others):

```bash
sudo growpart /dev/sda 1
sudo resize2fs /dev/sda1
```

## After the first start

The machine is an installer machine like any other. [Automatic updates](/docs/deployment/updates) install new releases in the maintenance window and the operating system's security updates every day, the [`bulwark` command](/docs/deployment/installer/command) controls the updater, and [backups](/docs/deployment/installer/backups) run before every update.
