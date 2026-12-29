import { parseCurlCommand } from '@application/helpers/parse-curl.util';

describe('parseCurlCommand', () => {
  it('parses a bearer curl with headers and JSON body', () => {
    const parsed = parseCurlCommand(
      `curl -X POST 'https://api.example.com/v1/tags' -H 'Authorization: Bearer env:TAG_TOKEN' -H 'Accept: application/json' -d '{"active":true}'`,
    );
    expect(parsed).toMatchObject({
      url: 'https://api.example.com/v1/tags',
      method: 'POST',
      headers: {
        Authorization: 'Bearer env:TAG_TOKEN',
        Accept: 'application/json',
      },
      body: { active: true },
    });
  });

  it('accepts a plain absolute URL', () => {
    expect(parseCurlCommand('https://api.example.com/tags')).toEqual({
      url: 'https://api.example.com/tags',
      method: 'GET',
      headers: {},
    });
  });
});
