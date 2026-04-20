import re
import os

patient_ids = set()

for file in os.listdir(r"C:\Users\HP\Downloads\archive\Palm"):
    # Extract number like 031, 002 etc.
    match = re.search(r'(\d+)', file)
    if match:
        patient_ids.add(match.group())

print("Total unique patients:", len(patient_ids))

# patient_class = {}

# for file in os.listdir(r"C:\Users\HP\Downloads\archive\Palm"):
#     match = re.search(r'(\d+)', file)
#     if match:
#         pid = match.group()
#         if file.startswith("Anemic"):
#             label = 1
#         else:
#             label = 0
        
#         if pid in patient_class:
#             if patient_class[pid] != label:
#                 print("ERROR: Patient with mixed labels:", pid)
#         else:
#             patient_class[pid] = label

# print("Checked patient label consistency.")

import os
import re

folder_path = r"C:\Users\HP\Downloads\archive\Palm"

patient_class = {}

for file in os.listdir(folder_path):
    
    if file.startswith("Anemic"):
        label = 1
        match = re.search(r'Pa-\d+', file)
    elif file.startswith("Non-Anemic"):
        label = 0
        match = re.search(r'P-\d+', file)
    else:
        continue
    
    if match:
        pid = match.group()
        
        if pid in patient_class:
            if patient_class[pid] != label:
                print("ERROR: Patient with mixed labels:", pid)
        else:
            patient_class[pid] = label

print("Total unique patients:", len(patient_class))
print("Checked patient label consistency.")