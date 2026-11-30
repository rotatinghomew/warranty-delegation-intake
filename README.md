# 设备联保递交

使用 Node.js 22。仓库数据用于本地合成联调。

`materials/delegation.json` 记录合成机构、代表身份、工厂设备记录及待递交的校验数据。设备权责仅在指定地区成立。

运行已有资料与接口检查：

```sh
npm test
```

依赖由 `npm ci` 按锁文件准备。`node saml-fixture.mjs main-vendor oper-1 req-81` 输出一份带签名的 SAML 2.0 Assertion 及该次联调用的公钥。联调入口的实体标识是 `urn:local:industrial-warranty`，目的地址是 `http://127.0.0.1/saml/consume`。请求号和登录所用组织从调用时传入。本机模拟签发方每次创建独立的临时密钥。接入侧应从独立登记获得所用公钥。

`node sink.mjs 7809 /tmp/region-receipts.json` 启动地区台的独立收件接口。`POST /records` 接受包含提交号 `id` 和材料 `payload` 的 JSON，`GET /receipts/{id}` 可查询其受理。使用 `fixture-signing.mjs` 的 `new`、`sign` 操作，可为工厂试验账户分别生成密钥、签署本地请求正文。

同一报告的 `revision` 区分正文更新。`profile` 表示厂方规定的摘要、保留字段和可增加的意见段。`identity_notices` 为厂方后续可下发的身份登记，账号以机构及主体合记。
