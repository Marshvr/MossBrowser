(function () {
    function syncSvgActiveView() {
        var hv = document.getElementById("home-view");
        if (hv && hv.style.display !== "none") {
            hv.style.cssText = "position:relative;flex:1;width:100%;height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:24px;z-index:5;";
        }
        ["games-view", "chat-view", "browser-view"].forEach(function (vid) {
            var el = document.getElementById(vid);
            if (el && el.style.display !== "none") {
                el.style.position = "relative";
                el.style.flex = "1";
                el.style.width = "100%";
                el.style.height = "100%";
            }
        });
    }
    syncSvgActiveView();
    var origSwitchTab = window.switchTab;
    window.switchTab = function (id) {
        if (typeof origSwitchTab === "function") origSwitchTab(id);
        syncSvgActiveView();
    };
