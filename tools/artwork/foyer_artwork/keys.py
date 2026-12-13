"""Personal API keys, read from a keys.env file (KEY=value lines; # comments).

The values are returned to the code that makes the HTTP call and go nowhere else: this module never prints,
logs or writes them, and nothing in the tools puts them into a pack, a file name or a message.
Git ignores keys.env (see .gitignore); keep it outside any folder you publish.
"""
import os


def load(path):
    """Return {NAME: value} from a keys.env file, or {} when the file does not exist."""
    keys = {}
    if not path or not os.path.isfile(path):
        return keys
    with open(path, encoding='utf-8') as f:
        for line in f:
            line = line.strip()
            if not line or line.startswith('#') or '=' not in line:
                continue
            name, value = line.split('=', 1)
            value = value.strip().strip('"').strip("'")
            if value:
                keys[name.strip()] = value
    return keys


def default_path(repo_root):
    """keys.env in the repository root (ignored by Git)."""
    return os.path.join(repo_root, 'keys.env')


def summary(keys):
    """Which keys are present, as booleans only, for a progress message."""
    return {name: bool(keys.get(name)) for name in ('TMDB', 'SGDB')}
