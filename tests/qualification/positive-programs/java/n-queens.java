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
int n=(int)num(d.get("n"));int[] cols=new int[n];boolean[] used=new boolean[n],up=new boolean[2*n+1],down=new boolean[2*n+1];List<Object> out=new ArrayList<>();class DFS{void go(int r){if(r==n){List<String> board=new ArrayList<>();for(int c:cols)board.add(".".repeat(c)+"Q"+".".repeat(n-c-1));out.add(board);return;}for(int c=0;c<n;c++)if(!used[c]&&!up[r+c]&&!down[r-c+n]){cols[r]=c;used[c]=up[r+c]=down[r-c+n]=true;go(r+1);used[c]=up[r+c]=down[r-c+n]=false;}}}new DFS().go(0);return out;
    }
}
