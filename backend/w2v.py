import numpy as np, torch, torch.nn as nn
from transformers import Wav2Vec2Model

L, D = 13, 1536   # 13 hidden states, mean + std of 768 dims

class Head(nn.Module):
    def __init__(self):
        super().__init__()
        self.lw = nn.Parameter(torch.zeros(L))
        self.net = nn.Sequential(nn.LayerNorm(D), nn.Dropout(0.3),
                                 nn.Linear(D, 256), nn.ReLU(),
                                 nn.Dropout(0.3), nn.Linear(256, 2))
    def forward(self, x):
        w = torch.softmax(self.lw, 0)
        return self.net((x * w[None, :, None]).sum(1))

class Detector:
    def __init__(self, head_path="head_w2v.pt"):
        self.w2v = Wav2Vec2Model.from_pretrained("facebook/wav2vec2-base").eval()
        self.head = Head()
        self.head.load_state_dict(torch.load(head_path, map_location="cpu"))
        self.head.eval()

    @torch.no_grad()
    def __call__(self, wins):
        x = torch.from_numpy(np.stack(wins)).float()
        x = (x - x.mean(1, keepdim=True)) / (x.std(1, keepdim=True) + 1e-7)
        hs = self.w2v(x, output_hidden_states=True).hidden_states
        m = torch.stack([h.mean(1) for h in hs], 1)
        s = torch.stack([h.std(1) for h in hs], 1)
        return torch.softmax(self.head(torch.cat([m, s], -1)), 1)[:, 1].numpy()
