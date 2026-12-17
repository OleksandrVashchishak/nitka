// Мінімальний клієнт Telegram Bot API на fetch. Токен ніколи не потрапляє в повідомлення про помилки.

export interface TgUser {
  id: number;
  is_bot: boolean;
  first_name?: string;
  username?: string;
}

export interface TgChat {
  id: number;
  type: string;
  title?: string;
}

export interface TgMessage {
  message_id: number;
  chat: TgChat;
  from?: TgUser;
  text?: string;
  migrate_to_chat_id?: number;
  reply_to_message?: TgMessage;
}

export interface TgCallbackQuery {
  id: string;
  from: TgUser;
  message?: TgMessage;
  data?: string;
}

export interface TgUpdate {
  update_id: number;
  message?: TgMessage;
  callback_query?: TgCallbackQuery;
  my_chat_member?: { chat: TgChat };
}

export interface InlineButton {
  text: string;
  callback_data: string;
}

export type InlineKeyboard = InlineButton[][];

/** Inline-кнопки або будь-яка інша reply_markup (наприклад force_reply). */
export type Markup = InlineKeyboard | Record<string, unknown>;

function markup(m?: Markup): Record<string, unknown> {
  if (!m) return {};
  return { reply_markup: Array.isArray(m) ? { inline_keyboard: m } : m };
}

export class TelegramError extends Error {
  constructor(
    public readonly method: string,
    public readonly code: number,
    description: string,
    public readonly retryAfter?: number,
  ) {
    super(`Telegram ${method}: ${code} ${description}`);
  }
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export class Telegram {
  private readonly base: string;
  /** Повідомлення в чат — не частіше 1/с (ліміт Telegram), по черзі. */
  private sendChain: Promise<unknown> = Promise.resolve();
  private lastSendAt = 0;

  constructor(token: string) {
    this.base = `https://api.telegram.org/bot${token}/`;
  }

  async call<T>(method: string, params: Record<string, unknown> = {}, timeoutMs = 15_000): Promise<T> {
    for (let attempt = 0; ; attempt++) {
      let res: Response;
      try {
        res = await fetch(this.base + method, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(params),
          signal: AbortSignal.timeout(timeoutMs),
        });
      } catch (e) {
        // Мережеві помилки: fetch може вкласти URL (з токеном) у cause — віддаємо лише тип помилки.
        const name = e instanceof Error ? e.name : 'Error';
        throw new TelegramError(method, 0, `network ${name}`);
      }
      const body = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        result?: T;
        description?: string;
        error_code?: number;
        parameters?: { retry_after?: number };
      };
      if (body.ok) return body.result as T;
      const retryAfter = body.parameters?.retry_after;
      if (res.status === 429 && retryAfter && attempt < 3) {
        await sleep((retryAfter + 1) * 1000);
        continue;
      }
      throw new TelegramError(method, body.error_code ?? res.status, body.description ?? 'error', retryAfter);
    }
  }

  getUpdates(offset: number, timeoutSec = 50): Promise<TgUpdate[]> {
    return this.call<TgUpdate[]>(
      'getUpdates',
      { offset, timeout: timeoutSec, allowed_updates: ['message', 'callback_query', 'my_chat_member'] },
      (timeoutSec + 15) * 1000,
    );
  }

  /** Надіслати HTML-повідомлення. Черга гарантує паузу ≥ 1 с між повідомленнями. */
  send(chatId: number, html: string, keyboard?: Markup): Promise<TgMessage> {
    const job = this.sendChain.then(async () => {
      const wait = this.lastSendAt + 1050 - Date.now();
      if (wait > 0) await sleep(wait);
      try {
        return await this.call<TgMessage>('sendMessage', {
          chat_id: chatId,
          text: html,
          parse_mode: 'HTML',
          link_preview_options: { is_disabled: true },
          ...markup(keyboard),
        });
      } finally {
        this.lastSendAt = Date.now();
      }
    });
    this.sendChain = job.catch(() => undefined);
    return job;
  }

  async edit(chatId: number, messageId: number, html: string, keyboard?: InlineKeyboard): Promise<void> {
    try {
      await this.call('editMessageText', {
        chat_id: chatId,
        message_id: messageId,
        text: html,
        parse_mode: 'HTML',
        link_preview_options: { is_disabled: true },
        ...(keyboard ? { reply_markup: { inline_keyboard: keyboard } } : {}),
      });
    } catch (e) {
      // Той самий текст — не помилка.
      if (e instanceof TelegramError && /not modified/i.test(e.message)) return;
      throw e;
    }
  }

  answerCallback(id: string, text?: string): Promise<unknown> {
    return this.call('answerCallbackQuery', { callback_query_id: id, ...(text ? { text } : {}) }).catch(
      () => undefined,
    );
  }
}

/** Екранування для parse_mode=HTML. */
export function esc(s: unknown): string {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}
