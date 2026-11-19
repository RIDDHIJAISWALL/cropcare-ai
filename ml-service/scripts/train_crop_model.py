
import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.ensemble import RandomForestClassifier
from sklearn.preprocessing import LabelEncoder
import joblib
import os

def train():
    data_path = os.path.join("data", "crop_production.csv")
    print(f"Loading Crop Production Dataset from {data_path}...")
    
    if not os.path.exists(data_path):
        print(f"Error: {data_path} not found.")
        return
        
    df = pd.read_csv(data_path)
    print(f"Dataset loaded! Found {len(df)} records.")
    
    # 1. Clean data (strip whitespace and drop NAs in target columns)
    cols_to_use = ['State_Name', 'District_Name', 'Season', 'Crop']
    df = df.dropna(subset=cols_to_use)
    
    for col in cols_to_use:
        df[col] = df[col].astype(str).str.strip()
        
    print(f"Unique Crops found: {len(df['Crop'].unique())}")
    
    # 2. Encode categorical features
    print("Encoding categorical features...")
    le_state = LabelEncoder()
    le_district = LabelEncoder()
    le_season = LabelEncoder()
    
    df['State_Encoded'] = le_state.fit_transform(df['State_Name'])
    df['District_Encoded'] = le_district.fit_transform(df['District_Name'])
    df['Season_Encoded'] = le_season.fit_transform(df['Season'])
    
    # 3. Split data into Features (X) and Labels (y)
    X = df[['State_Encoded', 'District_Encoded', 'Season_Encoded']]
    y = df['Crop'] # We let RF handle string labels directly for the output
    
    # 4. Split into training and testing sets
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)
    
    # 5. Initialize and train the Random Forest Classifier
    print("Training Random Forest Model... This might take a minute depending on dataset size.")
    model = RandomForestClassifier(n_estimators=50, max_depth=15, n_jobs=-1, random_state=42)
    model.fit(X_train, y_train)
    
    # 6. Evaluate the model
    accuracy = model.score(X_test, y_test)
    print(f"Model trained! Accuracy on test data: {accuracy * 100:.2f}%")
    
    # 7. Save the trained model and encoders to the 'models' folder
    os.makedirs("models", exist_ok=True)
    
    joblib.dump(model, os.path.join("models", "crop_rf_model.pkl"), compress=3)
    joblib.dump(le_state, os.path.join("models", "le_state.pkl"), compress=3)
    joblib.dump(le_district, os.path.join("models", "le_district.pkl"), compress=3)
    joblib.dump(le_season, os.path.join("models", "le_season.pkl"), compress=3)
    
    print("Model and encoders successfully saved to the 'models' directory.")

if __name__ == "__main__":
    train()
