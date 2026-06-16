import re
from bs4 import BeautifulSoup

KNOWN_SKILLS = [
    'Python', 'JavaScript', 'TypeScript', 'React', 'Node.js',
    'FastAPI', 'Django', 'Flask', 'SQL', 'PostgreSQL', 'MySQL', 'MongoDB',
    'Docker', 'AWS', 'GCP', 'Azure', 'Kubernetes', 'Terraform',
    'Machine Learning', 'Deep Learning', 'NLP', 'LLM', 'Generative AI',
    'TensorFlow', 'PyTorch', 'scikit-learn', 'Pandas', 'NumPy',
    'Java', 'C++', 'C#', 'Go', 'Rust', 'Swift', 'Kotlin', 'Scala',
    'Flutter', 'React Native', 'Next.js', 'Vue', 'Angular', 'Svelte',
    'Redis', 'Kafka', 'GraphQL', 'REST', 'Git', 'Linux', 'Bash',
    'Figma', 'Product Management', 'Data Analysis', 'Excel', 'Tableau',
    'Spark', 'Hadoop', 'Airflow', 'dbt', 'Snowflake', 'BigQuery',
    'Selenium', 'Playwright', 'Jest', 'Pytest', 'CI/CD', 'Jenkins',
    'Ruby', 'PHP', 'Elixir', 'Haskell', 'R',
]


def clean_html(raw: str, max_chars: int = 5000) -> str:
    if not raw:
        return ''
    text = BeautifulSoup(raw, 'html.parser').get_text(separator=' ')
    text = re.sub(r'\s+', ' ', text).strip()
    return text[:max_chars]


def extract_skills(text: str) -> list:
    lower = text.lower()
    return [s for s in KNOWN_SKILLS if s.lower() in lower]
