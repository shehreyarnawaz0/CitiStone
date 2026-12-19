import base64
import os

os.makedirs('src/assets', exist_ok=True)

with open('assets/logo_transparent.png', 'rb') as f:
    b64 = base64.b64encode(f.read()).decode('utf-8')
data_uri = f'data:image/png;base64,{b64}'

with open('assets/logo.jpg', 'rb') as f:
    b64_orig = base64.b64encode(f.read()).decode('utf-8')
data_uri_orig = f'data:image/jpeg;base64,{b64_orig}'

with open('src/assets/logoBase64.js', 'w', encoding='utf-8') as out:
    out.write(f'export const LOGO_TRANSPARENT_BASE64 = "{data_uri}";\n')
    out.write(f'export const LOGO_ORIGINAL_BASE64 = "{data_uri_orig}";\n')

print('Generated src/assets/logoBase64.js successfully')

