export const NAV_STRUCTURE = [
    {
        title: "About",
        href: "/pages/about/who-we-are",
        children: [
            { title: "Who We Are", href: "/pages/about/who-we-are" },
            { title: "Program History", href: "/pages/about/history" },
            { title: "From the Commandant", href: "/pages/about/commandant" },
            { title: "About This Repository", href: "/pages/home" }
        ]
    },
    {
        title: "Honor Guard",
        href: "/pages/honor-guard/honor-guard",
        children: [
            { title: "Overview", href: "/pages/honor-guard/honor-guard"},
            { title: "Creed & Motto", href: "/pages/honor-guard/creed" },
            { title: "Uniform", href: "/pages/honor-guard/uniform" },
            { title: "Ceremonies", href: "/pages/honor-guard/ceremonies" },
            { title: "Drill", href: "/pages/honor-guard/drill" },
            { title: "Exam", href: "/pages/honor-guard/exam" },
            {
                title: "Honor Guard Academy",
                href: "/pages/honor-guard/honor-guard-academy/about",
                children: [
                    { title: "Curriculum", href: "/pages/honor-guard/honor-guard-academy/curriculum" },
                    { title: "Cadre & Staff", href: "/pages/honor-guard/honor-guard-academy/staff" },
                    { title: "Graduation Criteria", href: "/pages/honor-guard/honor-guard-academy/graduation" }
                ]
            },
            { title: "Remote Training", href: "/pages/template"}
        ]
    },
    {
        title: "Color Guard",
        href: "/pages/color-guard/color-guard",
        children: [
            { title: "Overview", href: "/pages/color-guard/color-guard"},
            { title: "Uniform", href: "/pages/color-guard/uniform" }
        ]
    },
    {
        title: "Drill & Ceremonies",
        href: "/pages/drill/drill",
        children: [
            { title: "Overview", href: "/pages/drill/drill" },
            { title: "Flags & Precedence", href: "/pages/drill/flags" },
            {
                title: "Bugle Calls",
                href: "/pages/drill/bugle-calls",
                children: [
                    { title: "Bugle Call Scheduler", href: "/pages/drill/bugle-call-scheduler" }
                ]
            },
            
        ]
    },
    {
        title: "Library",
        href: "/pages/library/equipment",
        children: [
            { title: "Equipment", href: "/pages/library/equipment" },
            { title: "Acronyms & Abbreviations", href: "/pages/library/glossary" },
            { title: "Honor Guard Publications", href: "/pages/library/publications" },
            { title: "External Publications", href: "/pages/library/other-publications" },
            { title: "Branding & Emblems", href: "/pages/library/emblems" }
        ]
    }
];