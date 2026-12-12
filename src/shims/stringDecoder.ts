function getTextDecoderEncoding(encoding: string): string {
  switch (encoding.toLowerCase()) {
    case 'utf8':
      return 'utf-8'
    case 'ucs2':
    case 'utf16le':
      return 'utf-16le'
    case 'binary':
      return 'windows-1252'
    default:
      return encoding
  }
}

export class StringDecoder {
  private readonly decoder: TextDecoder

  constructor(encoding: string) {
    this.decoder = new TextDecoder(getTextDecoderEncoding(encoding))
  }

  write(buffer: Uint8Array): string {
    return this.decoder.decode(buffer, { stream: true })
  }

  end(buffer?: Uint8Array): string {
    return this.decoder.decode(buffer)
  }
}
