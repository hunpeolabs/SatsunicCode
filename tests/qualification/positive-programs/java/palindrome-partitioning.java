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
String s=str(d.get("text"));int n=s.length();boolean[][] pal=new boolean[n][n];for(int i=n-1;i>=0;i--)for(int j=i;j<n;j++)pal[i][j]=s.charAt(i)==s.charAt(j)&&(j-i<2||pal[i+1][j-1]);List<Object> out=new ArrayList<>();List<String> path=new ArrayList<>();class DFS{void go(int i){if(i==n){out.add(new ArrayList<>(path));return;}for(int j=i;j<n;j++)if(pal[i][j]){path.add(s.substring(i,j+1));go(j+1);path.remove(path.size()-1);}}}new DFS().go(0);return out;
    }
}
