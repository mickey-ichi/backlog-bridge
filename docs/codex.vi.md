# backlog-bridge với Codex

[English](codex.md)

## Cài plugin (nên dùng)

```bash
codex plugin marketplace add mickey-ichi/backlog-bridge
codex plugin add backlog-bridge@backlog-bridge
```

Plugin có sẵn MCP server (không cần `npx`, không cần cài global) và 4 skill: `backlog-connect`, `backlog-query`,
`backlog-write`, `backlog-sync`. Sau khi thêm marketplace, bạn cũng có thể cài từ danh sách plugin trong app Codex.
Cần Node.js 20+ trong `PATH`.

Cập nhật:

```bash
codex plugin marketplace upgrade backlog-bridge
codex plugin add backlog-bridge@backlog-bridge
```

Mở session Codex mới sau khi cài hoặc cập nhật. `codex mcp list` phải có `backlog-bridge`.

## Nối các space

Bảo Codex "kết nối backlog-bridge" (hoặc gọi tool `create_data_folder`). Nó tạo `~/.config/backlog-bridge/.env` từ
mẫu. Bạn tự mở file đó và điền mỗi space một cặp `<PREFIX>_SPACE` / `<PREFIX>_API_KEY`; đừng dán API key vào chat.
Sau đó hỏi "liệt kê các space Backlog" (`list_spaces`).

Codex chỉ truyền vài biến môi trường (như `HOME`, `PATH`) cho MCP server. Plugin chuyển thêm các biến sau từ môi trường
lúc mở Codex: `BACKLOG_BRIDGE_HOME`, `BACKLOG_BRIDGE_CONFIG`, `BACKLOG_BRIDGE_REVIEW`, `BACKLOG_BRIDGE_LANG`,
`BACKLOG_BRIDGE_CUSTOMER_LANG`. API key để trong file `.env`, không để trong shell.

## Thử

- "Cho xem PROJ-123 kèm comment."
- "Space của khách có gì thay đổi từ hôm qua?"
- "Soạn trả lời PROJ-123 là bản sửa đã lên staging." Skill đưa bản nháp ra và làm theo chế độ duyệt của bạn
  (`BACKLOG_BRIDGE_REVIEW`) trước khi gửi gì vào space của khách.

Mọi thao tác ghi đều chạy thử trước; Codex chỉ gửi (`send: true`) sau khi bạn duyệt đúng nội dung đó. Sync thật giữa
các project vẫn chạy trong terminal: `backlog-bridge sync` (`npm install -g backlog-bridge`).

## Không dùng plugin

Tự đăng ký server và cài skill global:

```bash
npm install -g backlog-bridge
backlog-bridge setup          # skill vào ~/.agents/skills (Codex, Cursor), ~/.claude/skills, ~/.codex/skills
codex mcp add backlog-bridge -- backlog-bridge mcp
```

`backlog-bridge mcp --config` in cấu hình cho mọi client. Đừng để cùng lúc plugin và mục
`[mcp_servers.backlog-bridge]`: Codex sẽ chạy hai server có cùng tool.

## Xử lý lỗi

| Hiện tượng | Cách xử lý |
|---|---|
| Codex không có tool backlog-bridge | Mở session mới; `codex plugin list` phải báo `installed, enabled` |
| `list_spaces` báo chưa có space | Điền `~/.config/backlog-bridge/.env` (hoặc thư mục trong `BACKLOG_BRIDGE_HOME`) |
| Biến trong shell bị bỏ qua | Chỉ các biến ở trên được chuyển; phần còn lại để trong `.env` |
| Tool bị timeout | Plugin đặt `tool_timeout_sec = 120`; tìm kiếm quá lớn vẫn có thể lâu hơn, hãy thu hẹp |

## Upload ZIP vào ChatGPT

Tải **`backlog-bridge-<version>-plugin.zip`** trong Assets của [GitHub Releases](https://github.com/mickey-ichi/backlog-bridge/releases), rồi chọn file đó ở New Plugin. Không dùng Source code (zip/tar.gz): archive source chứa symlink `.claude/skills` mà trình upload từ chối.

ZIP có manifest Agent Plugins 1.0 ở gốc, 4 skill và MCP server đóng kèm. MCP chạy local qua stdio: cần host desktop hỗ trợ local MCP và Node.js 20+. Upload không tạo server hosted cho ChatGPT web/mobile. Sau khi cài, kiểm tra đủ 4 skill và kết nối MCP; gọi `list_spaces` để xác nhận runtime.

Tự đóng gói từ source: `npm ci && npm run pack:plugin` (cần Python 3.9+); file nằm trong `build/`.
