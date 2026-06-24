from fastapi import APIRouter

router = APIRouter(
    prefix="/v1/service",
    tags=["Services"],
)

@router.get("/")
def get_services():
    # Public endpoint: no authentication required
    return [
        {
            "id": 1,
            "title": "Interactive Coding Bootcamps",
            "description": "Join our cohort-based, instructor-led bootcamps focusing on backend software engineering. Learn PostgreSQL schema architecture, FastAPI routing patterns, query optimization, and modern deployment strategies.",
            "icon": "fa-laptop-code",
            "color_class": "indigo"
        },
        {
            "id": 2,
            "title": "Enterprise Team Upskilling",
            "description": "Customized training programs tailored to your company's development stack. We train your developers on building highly performant ASGI services, migrations handling with Alembic, and scalable security patterns.",
            "icon": "fa-users-gear",
            "color_class": "rose"
        },
        {
            "id": 3,
            "title": "1-on-1 Mentorship Sessions",
            "description": "Book dedicated consultation hours with senior backend engineers. Get hands-on code reviews, architecture diagram validation, and career path guidance centered on modern cloud-native systems.",
            "icon": "fa-graduation-cap",
            "color_class": "emerald"
        },
        {
            "id": 4,
            "title": "Accredited Certifications",
            "description": "Earn verified cryptographic certificates with secure validation codes and QR validation. Validate your knowledge base in backend technologies with shareable credentials for LinkedIn.",
            "icon": "fa-award",
            "color_class": "amber"
        }
    ]
