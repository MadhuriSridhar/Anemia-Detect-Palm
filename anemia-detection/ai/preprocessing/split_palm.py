import os
import shutil

# Source folder (where all mixed images are)
SOURCE_DIR = "ai/data/raw/palm_all"

# Target folders
ANEMIA_DIR = "ai/data/raw/palm/anemia"
NON_ANEMIA_DIR = "ai/data/raw/palm/non_anemia"

# Create target folders if not exist
os.makedirs(ANEMIA_DIR, exist_ok=True)
os.makedirs(NON_ANEMIA_DIR, exist_ok=True)

anemia_count = 0
non_anemia_count = 0

for filename in os.listdir(SOURCE_DIR):

    file_path = os.path.join(SOURCE_DIR, filename)

    # Skip if not image
    if not filename.lower().endswith((".png", ".jpg", ".jpeg")):
        continue

    # Check filename
    if "anemic" in filename.lower() and "non-anemic" not in filename.lower():
        shutil.copy(file_path, ANEMIA_DIR)
        anemia_count += 1

    elif "non-anemic" in filename.lower():
        shutil.copy(file_path, NON_ANEMIA_DIR)
        non_anemia_count += 1

print("Splitting completed.")
print("Anemia images:", anemia_count)
print("Non-Anemia images:", non_anemia_count)