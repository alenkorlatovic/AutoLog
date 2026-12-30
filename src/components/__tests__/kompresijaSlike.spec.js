import { describe, it, expect } from 'vitest'
import { komprimirajSliku } from '../../kompresijaSlike'

describe('Validacija fotografija računa', () => {
  it('odbija nedopušteni format', async () => {
    await expect(komprimirajSliku({ type: 'application/pdf', size: 1024 })).rejects.toThrow(
      'Odaberite JPG, PNG ili WEBP fotografiju.',
    )
  })

  it('odbija fotografiju veću od 15 MB', async () => {
    await expect(
      komprimirajSliku({ type: 'image/jpeg', size: 15 * 1024 * 1024 + 1 }),
    ).rejects.toThrow('Izvorna fotografija ne smije biti veća od 15 MB.')
  })
})
