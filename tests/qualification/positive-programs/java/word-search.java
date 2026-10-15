import java.util.*;
public class Solution {
    @SuppressWarnings("unchecked") static Map<String,Object> obj(Object x) { return (Map<String,Object>)x; }
    @SuppressWarnings("unchecked") static List<Object> list(Object x) { return (List<Object>)x; }
    static long num(Object x) { return ((Number)x).longValue(); }
    static String str(Object x) { return (String)x; }
    static long[] arr(Object x) { List<Object> a=list(x); long[] r=new long[a.size()]; for(int i=0;i<r.length;i++)r[i]=num(a.get(i)); return r; }
    static List<Object> boxed(long[] a) { List<Object> r=new ArrayList<>(); for(long x:a)r.add(x);return r; }
    public static Object solve(Object data) {
        Map<String,Object> d=obj(data);
List<Object> rows=list(d.get("board"));char[][] b=new char[rows.size()][];boolean[][] used=new boolean[rows.size()][];for(int i=0;i<b.length;i++){Object r=rows.get(i);if(r instanceof String)b[i]=str(r).toCharArray();else{List<Object> cs=list(r);b[i]=new char[cs.size()];for(int j=0;j<cs.size();j++)b[i][j]=str(cs.get(j)).charAt(0);}used[i]=new boolean[b[i].length];}String w=str(d.get("word"));class DFS{boolean go(int r,int c,int i){if(r<0||c<0||r>=b.length||c>=b[r].length||used[r][c]||b[r][c]!=w.charAt(i))return false;if(i==w.length()-1)return true;used[r][c]=true;boolean yes=go(r+1,c,i+1)||go(r-1,c,i+1)||go(r,c+1,i+1)||go(r,c-1,i+1);used[r][c]=false;return yes;}}DFS f=new DFS();for(int r=0;r<b.length;r++)for(int c=0;c<b[r].length;c++)if(f.go(r,c,0))return true;return false;
    }
}
