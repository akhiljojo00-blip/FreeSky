const test = require("node:test");
const assert = require("node:assert/strict");
const {
  Updates,
  findUpdate,
  installsItself,
  verifyManifest,
} = require("../app/updates");

const release = (version, ...names) => ({
  tag_name: "v" + version,
  assets: names.map((name) => ({
    name: name.startsWith("latest") ? name : "FreeSky-" + version + "-" + name,
    state: "uploaded",
  })),
});
const mac = release("0.10.1", "mac-arm64.zip", "latest-mac.yml");
const manifest = {
  version: "0.10.1",
  files: [
    {
      url: "FreeSky-0.10.1-mac-arm64.zip",
      sha512: Buffer.alloc(64).toString("base64"),
    },
  ],
};

test("updates select the newest stable FreeSky platform and architecture", () => {
  const list = [
    { ...mac, draft: true, tag_name: "v1.0.0" },
    { ...mac, prerelease: true, tag_name: "v2.0.0" },
    release("4.0.0-beta", "mac-arm64.zip"),
    release("0.9.9", "mac-arm64.zip"),
    mac,
    release(
      "0.9.1",
      "win-x64-Setup.exe",
      "latest.yml",
      "linux-x64.AppImage",
      "latest-linux.yml",
    ),
  ];
  const latest = (os, arch = "x64", version = "0.8.3") =>
    findUpdate(list, version, os, arch);
  assert.equal(latest("darwin", "arm64").version, "0.10.1");
  assert.equal(latest("darwin"), undefined);
  assert.equal(latest("darwin", "arm64", "0.10.1"), undefined);
  assert.equal(latest("win32").version, "0.9.1");
  assert.ok(latest("linux").automatic);
  assert.equal(latest("linux", "arm64"), undefined);
  assert.equal(latest("win32", "x64", "1.0.1"), undefined);
  assert.equal(
    findUpdate([release("0.8.8", "linux-x64.tar.gz")], "0.8.0", "linux", "x64")
      .automatic,
    false,
  );
});

test("manifest must match the selected version, filename and SHA-512 format", () => {
  const target = findUpdate([mac], "0.6.1", "darwin", "arm64");
  verifyManifest(manifest, target);
  for (const bad of [
    { version: "1.0.0" },
    { files: [] },
    { files: [{ ...manifest.files[0], sha512: "" }] },
    {
      files: [
        ...manifest.files,
        {
          url: "https://example.org/foo.zip",
          sha512: manifest.files[0].sha512,
        },
      ],
    },
  ])
    assert.throws(() => verifyManifest({ ...manifest, ...bad }, target));
});

test("installsItself checks FreeSky uninstaller on Windows", () => {
  assert.equal(
    installsItself({
      platform: "win32",
      execPath:
        "C:\\Users\\test\\AppData\\Local\\Programs\\FreeSky\\FreeSky.exe",
      exists: (p) => p.endsWith("Uninstall FreeSky.exe"),
    }),
    true,
  );
  assert.equal(
    installsItself({
      platform: "win32",
      execPath:
        "C:\\Users\\test\\AppData\\Local\\Programs\\FreeSky\\FreeSky.exe",
      exists: (p) => p.endsWith("Uninstall Opensky.exe"),
    }),
    false,
  );
});

test("upstream auto-updater is isolated and never contacts saadkamal/opensky", async () => {
  let requests = 0;
  let opened = 0;
  const dialogs = [];
  const client = new Updates({
    app: { getVersion: () => "0.9.21", isPackaged: true },
    platform: "win32",
    arch: "x64",
    request: async () => {
      requests++;
      throw Error("Should never make network requests while isolated.");
    },
    shell: {
      openExternal: async () => {
        opened++;
      },
    },
    ask: async (info) => {
      dialogs.push(info);
      return true;
    },
    busy: () => false,
    beforeRestart: () => {},
  });

  client.schedule(true);
  assert.equal(client.enabled, false);
  assert.equal(client.shouldTell(undefined), false);
  assert.equal(await client.latest(), undefined);
  await client.check(false);
  assert.equal(dialogs.length, 0);
  await client.check(true);
  assert.equal(dialogs.length, 1);
  assert.match(dialogs[0].title, /disabled/i);
  await client.page({ version: "9.9.9" });
  assert.equal(requests, 0);
  assert.equal(opened, 0);
  client.close();
});
