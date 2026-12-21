# 《雨落汴京》GitHub 协作速查

团队默认走 **从 main 开分支 → 提交 PR → 作者自测并合并 → 检查 Vercel 线上版本**。PR（Pull Request）是把分支合入主分支的申请，里面能看到本次改了哪些文件、各项检查是否通过。

用收到邀请的 GitHub 账号接受邀请后，有写权限的协作者可以在同一个仓库推送分支，也可以合并自己开的 PR。目前 `main` 没有要求他人审批的分支规则，作者自测通过、PR 可以合并时，就可以自己点合并。如果日后仓库启用了必需审批或检查，按 PR 页面提示完成对应步骤。

## 一次任务怎么交

1. **打开仓库。** 第一次使用 Codex 时，把 [项目仓库地址](https://github.com/yidanzhu35-a11y/BianjingDelivery) 给它，让它克隆项目或确认当前目录对应这个仓库。需要推送和开 PR 时，使用已接受邀请、具备写权限的 GitHub 账号连接工具。
2. **开分支并完成任务。** 让 Codex 从最新的 `origin/main` 开一个分支，按你给的需求和验收条件修改。提交任务实际改动的文件。团队日常协作无需打包或上传 ZIP。
3. **提交 PR 并自测。** 让 Codex 先跑本地检查，再推送分支、开一个目标为 `main` 的普通 PR。到 **Files changed** 检查内容。如果 PR 显示 Vercel Preview，打开预览验证本次改动；预览入口未出现时，可用本地版本复测。需要修正时继续推送同一个分支，原 PR 会自动更新。
4. **自己合并。** 自测通过且 PR 显示可合并后，作者直接使用页面上的 **Merge** 按钮。若 GitHub 提示有冲突，让 Codex 同步最新 `main`，检查双方在同一处的修改并解决冲突，复测后再合并。
5. **确认上线。** 合并后等 Vercel 的 Production 部署成功，再打开 [《雨落汴京》线上版](https://bianjingdelivery.vercel.app/) 检查本次改动。线上地址适合验证已合并的版本；合并前要看这个 PR 的改动，用 Preview 或本地。页面还是旧版时，先检查本次部署的状态和对应提交，再刷新页面。

## 可复制给 Codex 的任务模板

**开工**

> 仓库「　」。需求「　」。改动范围或相关材料「　」。验收条件「　」。请确认当前仓库，保留已有未提交修改，从最新 origin/main 开新分支完成任务。按验收条件验证，并告诉我改了哪些文件、哪些检查已通过、哪些还待验证。

**提交 PR 和自测**

> 请核对本次差异，只提交任务相关文件。把当前分支推送到仓库，开一个合入 main 的普通 PR。写清楚需求、改动和验证结果，把 PR 链接以及可用的 Vercel Preview 链接发给我。自测重点是「　」。

**合并并检查上线**

> PR 链接「　」。我已完成自测。请确认 PR 可合并、GitHub 要求的检查已通过，然后合并到 main。等 Vercel Production 部署完成后，在线上检查「　」，把部署和验证结果告诉我。

参考 [GitHub 合并 PR 文档](https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/incorporating-changes-from-a-pull-request/merging-a-pull-request) 和 [Vercel 与 GitHub 的部署说明](https://vercel.com/docs/git/vercel-for-github)。
