/* AI Roadmap 2027, shown on roadmap.html and as a strip on the home page.
   Hand-edited: change this file and reload, no build needed.
   Phases and topics are shown in the order written here. A topic is a
   string, or { name, detail, course, handbook } where `course` is a course
   slug (as in data.js) to link that topic to its recordings, and `handbook`
   a handbook slug (as in handbooks.js) to link it to its handbook. */
window.ROADMAP = {
  title: "AI Roadmap 2027",
  phases: [
    {
      name: "Foundations",
      groups: [
        {
          name: "Math",
          topics: [
            { name: "Linear Algebra", course: "linear-algebra-mit", handbook: "essence-of-linear-algebra" },
            { name: "Calculus", detail: "Derivatives, partial derivatives, chain rule, gradients" },
            "Probability",
            "Statistics",
            { name: "Optimization basics", detail: "Gradient descent" },
          ],
        },
        {
          name: "Programming",
          topics: [{ name: "Python Fundamentals and OOP", course: "python-big-data" }, { name: "Git & GitHub", course: "git-github-big-data" }, { name: "Linux basics", course: "linux-big-data" }],
        },
      ],
    },
    {
      name: "CS Core + Data",
      groups: [
        {
          topics: [
            "Data Structures",
            "Algorithms",
            "SQL",
            "NumPy, Pandas, Matplotlib/Seaborn",
            "Data Cleaning & EDA",
          ],
        },
      ],
    },
    {
      name: "Machine Learning",
      groups: [
        {
          topics: [
            "Supervised / Unsupervised Learning",
            "scikit-learn",
            "Model Evaluation, Overfitting, Cross-validation",
            "Feature Engineering",
          ],
        },
      ],
    },
    {
      name: "Deep Learning",
      groups: [
        {
          topics: [
            "Neural Networks",
            "PyTorch",
            "CNNs, RNNs",
            "Transformers & Attention",
            { name: "Specialization", detail: "NLP/LLMs or Computer Vision" },
          ],
        },
      ],
    },
    {
      name: "AI Engineering + Deployment",
      groups: [
        {
          topics: [
            "FastAPI + Docker",
            "LLM APIs & Prompting",
            "RAG, Embeddings, Vector DBs",
            "Agents & Tool use",
            "Evals & Fine-tuning",
            { name: "MLOps", detail: "Tracking, pipelines, monitoring" },
            "Design Patterns",
          ],
        },
      ],
    },
  ],
};
