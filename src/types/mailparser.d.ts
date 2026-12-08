// Minimal typings for the parts of mailparser the inbox uses (the package ships no types).
declare module "mailparser" {
  export interface EmailAddress {
    address?: string;
    name?: string;
  }
  export interface AddressObject {
    value: EmailAddress[];
    text?: string;
  }
  export interface Attachment {
    filename?: string;
    contentType: string;
    content: Buffer;
    size: number;
    cid?: string;
  }
  export interface ParsedMail {
    from?: AddressObject;
    to?: AddressObject | AddressObject[];
    cc?: AddressObject | AddressObject[];
    subject?: string;
    date?: Date;
    messageId?: string;
    inReplyTo?: string;
    references?: string | string[];
    text?: string;
    html?: string | false;
    attachments?: Attachment[];
    headerLines?: { key: string; line: string }[];
  }
  export function simpleParser(source: Buffer | string, options?: Record<string, unknown>): Promise<ParsedMail>;
}
