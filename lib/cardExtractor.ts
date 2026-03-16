import * as FileSystem from 'expo-file-system/legacy';

export type ExtractedCard = {
  name: string;
  company: string;
  position: string;
  email: string;
  phone: string;
  website: string;
  address: string;
};

export async function extractBusinessCard(imageUri: string): Promise<ExtractedCard> {
  // Use string literal 'base64' — avoids FileSystem.EncodingType.Base64 undefined issue
  const base64 = await FileSystem.readAsStringAsync(imageUri, {
    encoding: 'base64' as any,
  });

  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${process.env.EXPO_PUBLIC_OPENAI_API_KEY}`,
    },
    body: JSON.stringify({
      model: 'gpt-4o',
      max_tokens: 1024,
      messages: [
        {
          role: 'user',
          content: [
            {
              type: 'image_url',
              image_url: {
                url: `data:image/jpeg;base64,${base64}`,
              },
            },
            {
              type: 'text',
              text: `Extract all business card information from this image. Return ONLY a valid JSON object with exactly these fields (use empty string "" if not found):
{
  "name": "",
  "company": "",
  "position": "",
  "email": "",
  "phone": "",
  "website": "",
  "address": ""
}`,
            },
          ],
        },
      ],
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`API error ${response.status}: ${errText}`);
  }

  const json = await response.json();
  const text: string = json.choices?.[0]?.message?.content ?? '';

  const jsonMatch = text.match(/\{[\s\S]*\}/);
  if (!jsonMatch) throw new Error('Could not parse response');

  const parsed = JSON.parse(jsonMatch[0]);

  return {
    name: parsed.name || '',
    company: parsed.company || '',
    position: parsed.position || '',
    email: parsed.email || '',
    phone: parsed.phone || '',
    website: parsed.website || '',
    address: parsed.address || '',
  };
}
