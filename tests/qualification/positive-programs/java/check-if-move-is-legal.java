import java.util.*;
public class Solution {
    @SuppressWarnings("unchecked") static Map<String,Object> obj(Object x) { return (Map<String,Object>)x; }
    @SuppressWarnings("unchecked") static List<Object> list(Object x) { return (List<Object>)x; }
    static long num(Object x) { return ((Number)x).longValue(); }
    static String str(Object x) { return (String)x; }
    static long[] arr(Object x) { List<Object> a=list(x); long[] r=new long[a.size()]; for(int i=0;i<r.length;i++)r[i]=num(a.get(i)); return r; }
    static List<Object> boxed(long[] a) { List<Object> r=new ArrayList<>(); for(long x:a)r.add(x);return r; }
static char[][] chars(Object raw){List<Object> rows=list(raw);char[][] a=new char[rows.size()][];for(int i=0;i<a.length;i++){Object r=rows.get(i);if(r instanceof String)a[i]=str(r).toCharArray();else{List<Object> cs=list(r);a[i]=new char[cs.size()];for(int j=0;j<cs.size();j++)a[i][j]=str(cs.get(j)).charAt(0);}}return a;}
    public static Object solve(Object data) {
        Map<String,Object> d=obj(data);
char[][] a=chars(d.get("board"));int row=(int)num(d.get("row")),col=(int)num(d.get("column"));char color=str(d.get("color")).charAt(0),other=color=='B'?'W':'B';for(int dr=-1;dr<=1;dr++)for(int dc=-1;dc<=1;dc++){if(dr==0&&dc==0)continue;int r=row+dr,c=col+dc,count=0;while(r>=0&&r<8&&c>=0&&c<8&&a[r][c]==other){count++;r+=dr;c+=dc;}if(count>0&&r>=0&&r<8&&c>=0&&c<8&&a[r][c]==color)return true;}return false;
    }
}
