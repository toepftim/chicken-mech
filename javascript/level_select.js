
class LevelSelectMenu{
    constructor(game, container, chapter_select, level_container, tileset){
        this.game = game;
        game.link_menu(this);
        this.container = container;
        this.chapter_select = chapter_select;
        this.level_container = level_container;
        this.tileset = tileset;
        this.chapters = null;
        this.selected = 0;

        this.fetch_data();
    }

    fetch_data(){
        fetch("levels/level_list.json")
            .then(response => {
                if (!response.ok){
                    console.error("level list not found!");
                }else{
                    response.text().then(raw_level =>{
                        this.chapters = JSON.parse(raw_level);
                        this.setup_chapter_select();
                    })
                }
            });
    }
    

    setup_chapter_select(){
        this.button_prev = document.createElement("button");
        this.button_prev.innerText="<";
        this.button_prev.onclick = ()=>{
            if (this.selected > 0){
                --this.selected;
                this.change_chapter(this.selected);
            }
        };
        this.current_label = document.createElement("div");
        this.current_label.id = "selected-chapter";
        this.button_next = document.createElement("button");
        this.button_next.innerText=">";
        this.button_next.onclick = ()=>{
            if (this.selected < this.chapters.length-1){
                ++this.selected;
                this.change_chapter(this.selected);
            }
        };
        this.selected = 0;
        this.change_chapter(0);

        this.chapter_select.appendChild(this.button_prev);
        this.chapter_select.appendChild(this.current_label);
        this.chapter_select.appendChild(this.button_next);
    }


    async change_chapter(i){
        const chap = this.chapters[i];

        this.button_prev.style.visibility = i==0 ? "hidden" : null;
        this.button_next.style.visibility = (i == this.chapters.length - 1) ? "hidden" : null;

        this.current_label.innerText = chap.name;

        const lastPlayedChapter = localStorage.lastPlayedChapter;
        const lastPlayedLevel = lastPlayedChapter != i ? null : localStorage.lastPlayedLevel;
        console.log("last played level:", lastPlayedChapter, lastPlayedLevel);

        const lastUnlockedChapter = localStorage.getItem("lastUnlockedChapter");
        const lastUnlockedLevel = !lastUnlockedChapter ? (i==0 ? 0 : -1) : lastUnlockedChapter < i ? -1 : lastUnlockedChapter == i ? localStorage.lastUnlockedLevel : chap.levels.length;
        console.log("last unlocked: ",lastUnlockedLevel)

        this.level_container.innerHTML = "";
        const two_dig_format = Intl.NumberFormat(undefined, {minimumIntegerDigits:2})
        for (let li = 0; li<chap.levels.length; ++li){
            let num = two_dig_format.format(li+1);
            const button = document.createElement("button");
            button.innerText = num;
            if (lastUnlockedLevel>=li){
                button.classList.add(li < lastUnlockedLevel ? "won" : "unlocked");
                button.value = li
                button.addEventListener("click", (e)=>{
                    const level = e.target.value;
                    localStorage.setItem("lastPlayedChapter", i);
                    localStorage.setItem("lastPlayedLevel", level);
                    this.game.load_level(chap.levels[level], [i, level]);
                    this.container.style.display = "none";
                });

            }else{
                button.classList.add("locked");
            }
            if (li == lastPlayedLevel){
                button.classList.add("last-played")
            }
            this.level_container.appendChild(button);
        }

        
        this.container.style.setProperty("--bg", chap.colors.bg);
        this.container.style.setProperty("--fg1", chap.colors.fg1);
        this.container.style.setProperty("--fg2", chap.colors.fg2);
        this.container.style.setProperty("--numbers", chap.colors.numbers);

        this.tileset.src = chap.tileset
        await this.tileset.decode();
        const can = document.createElement("canvas");
        can.width = 32;
        can.height = 32;
        const ctx = can.getContext("2d");
        ctx.drawImage(this.tileset,
           3*32, 5*32, 32, 32,
           0,0,32,32
        )
        this.level_container.style.setProperty("--base", "url("+can.toDataURL()+")");

        ctx.drawImage(this.tileset,
           3*32, 3*32, 32, 32,
           0,0,32,32
        )
        this.level_container.style.setProperty("--won", "url("+can.toDataURL()+")");

        ctx.drawImage(this.tileset,
           3*32, 9*32, 32, 32,
           0,0,32,32
        )
        this.level_container.style.setProperty("--unlocked", "url("+can.toDataURL()+")");

        ctx.drawImage(this.tileset,
           3*32, 11*32, 32, 32,
           0,0,32,32
        )
        this.level_container.style.setProperty("--locked", "url("+can.toDataURL()+")");
        console.dir(this.level_container)

    }

    mark_won(level_id){
        console.log('marking level as won', level_id)
        let chapter, level;
        [chapter, level] = level_id;
        level = Number(level)+1;
        if (this.chapters[chapter].levels.length <= level){
            ++chapter;
            level = 0;
        }
        if (!(localStorage.lastUnlockedChapter>chapter || (localStorage.lastUnlockedChapter==chapter && localStorage.lastUnlockedLevel>=level))){
            localStorage.lastUnlockedChapter = chapter;
            localStorage.lastUnlockedLevel = level;
        }
    }

    show(){
        this.container.style.display = "block"
        this.change_chapter(this.selected);
    }
}