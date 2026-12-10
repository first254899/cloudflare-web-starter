# Install the portable skill

Copy the whole [cloudflare-web-stack directory](../skills/cloudflare-web-stack/) into the project location for your tool. Keep the directory name and its relative references intact.

| Tool        | Project location                         |
| ----------- | ---------------------------------------- |
| Codex       | `.agents/skills/cloudflare-web-stack/`   |
| Claude Code | `.claude/skills/cloudflare-web-stack/`   |
| OpenCode    | `.opencode/skills/cloudflare-web-stack/` |

If the destination exists, compare its instructions and merge changes deliberately. The repository copy does not modify user-wide skills. Open a chat in the project and ask the agent to use `cloudflare-web-stack`, select a profile, and run its local verification. [Codex skill guide](https://learn.chatgpt.com/docs/build-skills) · [Claude Code skill guide](https://code.claude.com/docs/en/skills) · [OpenCode skill guide](https://opencode.ai/docs/skills/)
