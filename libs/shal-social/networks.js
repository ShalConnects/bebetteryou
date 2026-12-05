/** Personal-post networks and the credential fields each one needs (saved under the `shal-` prefix). */
export const NETWORKS = { linkedin: 'LinkedIn', x: 'X', facebook: 'Facebook Page' }

export const FIELDS = {
  linkedin: [['accessToken', 'Access token'], ['memberId', 'Member ID (optional, read from the token)']],
  x: [['apiKey', 'API key'], ['apiSecret', 'API secret'], ['accessToken', 'Access token'], ['accessSecret', 'Access token secret']],
  facebook: [['accessToken', 'Page access token'], ['pageId', 'Page ID']],
}
