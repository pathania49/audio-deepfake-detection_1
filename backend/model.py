import numpy as np, librosa, torch, torch.nn as nn

SR, DUR = 16000, 4
N = SR * DUR

def blk(i, o):
    return nn.Sequential(
        nn.Conv2d(i, o, 3, padding=1), nn.BatchNorm2d(o), nn.ReLU(),
        nn.Conv2d(o, o, 3, padding=1), nn.BatchNorm2d(o), nn.ReLU(),
        nn.MaxPool2d(2))

class CNN2(nn.Module):
    def __init__(self):
        super().__init__()
        self.f = nn.Sequential(blk(1, 32), blk(32, 64), blk(64, 128), blk(128, 256),
                               nn.AdaptiveAvgPool2d(1), nn.Flatten())
        self.head = nn.Sequential(nn.Dropout(0.4), nn.Linear(256, 2))
    def forward(self, x):
        return self.head(self.f(x))

def load_model(path="model_v2.pt"):
    m = CNN2()
    m.load_state_dict(torch.load(path, map_location="cpu"))
    return m.eval()

def to_mel(y):
    mel = librosa.feature.melspectrogram(y=y, sr=SR, n_mels=64)
    db = librosa.power_to_db(mel, ref=np.max) / 80.0
    return db.astype(np.float16).astype(np.float32)
