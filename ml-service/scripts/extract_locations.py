import pandas as pd
import json
import os

df = pd.read_csv('ml-service/data/crop_production.csv')
df = df.dropna(subset=['State_Name', 'District_Name'])

locations = {}
for state in df['State_Name'].unique():
    state = str(state).strip()
    districts = df[df['State_Name'] == state]['District_Name'].unique()
    locations[state] = sorted([str(d).strip() for d in districts])

# Sort states
locations = {k: locations[k] for k in sorted(locations.keys())}

os.makedirs('frontend/src/data', exist_ok=True)
with open('frontend/src/data/locations.json', 'w') as f:
    json.dump(locations, f)

print(f"Extracted {len(locations)} states to frontend/src/data/locations.json")
